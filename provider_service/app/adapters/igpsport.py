from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import httpx

from ..config import settings
from .common import DownloadFile, ProviderError, normalize_download_file, parse_headers


def _to_iso(value: Any) -> str:
  if isinstance(value, (int, float)):
    ts = int(value)
    if ts > 10_000_000_000:
      ts = ts // 1000
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()
  s = str(value or "").strip()
  if not s:
    return datetime.now(timezone.utc).isoformat()
  for fmt in ("%Y.%m.%d", "%Y-%m-%d", "%Y-%m-%d %H:%M:%S"):
    try:
      return datetime.strptime(s, fmt).replace(tzinfo=timezone.utc).isoformat()
    except ValueError:
      continue
  return s


class IGPSportProvider:
  def __init__(self):
    self.login_url = settings.igpsport_login_url
    self.activities_url = settings.igpsport_activities_url
    self.file_url_template = settings.igpsport_file_url_template
    self.headers = parse_headers(settings.igpsport_headers_json)

  def _require(self, value: str | None, name: str) -> str:
    if not value:
      raise ProviderError(f"igpsport: missing config {name}", "missing_config")
    return value

  async def login(self, username: str, password: str) -> dict:
    url = self._require(self.login_url, "login_url")
    payload = {"username": username, "password": password, "appId": "igpsport-web"}
    async with httpx.AsyncClient(timeout=20) as client:
      try:
        res = await client.post(url, json=payload, headers=self.headers)
      except httpx.HTTPError:
        raise ProviderError("iGPSPORT login request failed.", "network_error", retryable=True)
    if res.status_code == 429:
      raise ProviderError("iGPSPORT rate limited login.", "rate_limited", retryable=True)
    if res.status_code >= 400:
      raise ProviderError("iGPSPORT login failed.", "auth_failed")
    body = res.json()
    if body.get("code") not in (0, "0", None):
      raise ProviderError(body.get("msg") or body.get("message") or "iGPSPORT login rejected.", "auth_failed")
    data = body.get("data") or {}
    access_token = data.get("access_token")
    refresh_token = data.get("refresh_token")
    if not access_token:
      raise ProviderError("iGPSPORT login response missing access token.", "auth_failed")
    return {"access_token": access_token, "refresh_token": refresh_token}

  async def list_activities(self, session: dict, cursor: str | None) -> tuple[list[dict], str | None, dict]:
    url = self._require(self.activities_url, "activities_url")
    page = int(cursor or "1")
    params = {"pageNo": page, "pageSize": 20, "reqType": 0, "sort": 1}
    headers = {
      **self.headers,
      "Authorization": f"Bearer {session['access_token']}",
    }
    async with httpx.AsyncClient(timeout=20) as client:
      try:
        res = await client.get(url, params=params, headers=headers)
      except httpx.HTTPError:
        raise ProviderError("iGPSPORT activities request failed.", "network_error", retryable=True)
    if res.status_code == 429:
      raise ProviderError("iGPSPORT rate limited request.", "rate_limited", retryable=True)
    if res.status_code in (401, 403):
      raise ProviderError("iGPSPORT auth expired.", "auth_required")
    if res.status_code >= 400:
      raise ProviderError("iGPSPORT activities request failed.", "provider_error")

    body = res.json()
    if body.get("code") not in (0, "0", None):
      raise ProviderError(body.get("msg") or body.get("message") or "iGPSPORT activities failed.", "provider_error")

    data = body.get("data") or {}
    rows = data.get("rows") or data.get("list") or data.get("records") or data.get("items") or []
    items: list[dict] = []
    ride_meta: dict[str, dict] = {}
    for row in rows:
      ride_id = str(row.get("rideId") or row.get("id") or "")
      if not ride_id:
        continue
      distance_m = float(row.get("rideDistance") or row.get("distance") or 0)
      if distance_m <= 0:
        continue
      items.append(
        {
          "id": ride_id,
          "title": str(row.get("title") or row.get("activityName") or f"iGPSPORT {ride_id}"),
          "startTime": _to_iso(row.get("startTime") or row.get("start_time")),
          "distanceM": distance_m,
          "durationS": float(row.get("totalMovingTime") or row.get("duration") or 0),
          "type": str(row.get("type") or row.get("sportType") or "ride"),
        }
      )
      ride_meta[ride_id] = {"rideId": ride_id}

    session["activity_meta"] = {**(session.get("activity_meta") or {}), **ride_meta}
    has_more = len(rows) >= 20
    next_cursor = str(page + 1) if has_more else None
    return items, next_cursor, session

  async def download_activity_file(self, session: dict, activity_id: str) -> tuple[DownloadFile, dict]:
    template = self._require(self.file_url_template, "file_url_template")
    ride_id = activity_id
    url = template.replace("{rideId}", ride_id).replace("{id}", ride_id)
    headers = {
      **self.headers,
      "Authorization": f"Bearer {session['access_token']}",
    }
    async with httpx.AsyncClient(timeout=30) as client:
      try:
        res = await client.get(url, headers=headers)
      except httpx.HTTPError:
        raise ProviderError("iGPSPORT file url request failed.", "network_error", retryable=True)
    if res.status_code == 429:
      raise ProviderError("iGPSPORT rate limited request.", "rate_limited", retryable=True)
    if res.status_code in (401, 403):
      raise ProviderError("iGPSPORT auth expired.", "auth_required")
    if res.status_code >= 400:
      raise ProviderError("iGPSPORT file url request failed.", "provider_error")

    body = res.json()
    if body.get("code") not in (0, "0", None):
      raise ProviderError(body.get("msg") or body.get("message") or "iGPSPORT file request failed.", "provider_error")
    raw_data = body.get("data")
    if isinstance(raw_data, str):
        file_url = raw_data
    elif isinstance(raw_data, dict):
        file_url = raw_data.get("url") or raw_data.get("downloadUrl") or raw_data.get("fileUrl")
    else:
        file_url = None
    if not isinstance(file_url, str) or not file_url:
      raise ProviderError("iGPSPORT file URL missing.", "provider_error")

    async with httpx.AsyncClient(timeout=60) as client:
      try:
        file_res = await client.get(file_url, headers=headers)
      except httpx.HTTPError:
        raise ProviderError("iGPSPORT file download failed.", "network_error", retryable=True)
    if file_res.status_code >= 400:
      raise ProviderError("iGPSPORT file download failed.", "provider_error")

    filename, mime_type, content = normalize_download_file(
      default_basename=f"igpsport-{activity_id}",
      file_url=file_url,
      filename_hint=None,
      content_type=file_res.headers.get("content-type"),
      content=file_res.content,
    )

    return (
      DownloadFile(
        filename=filename,
        mime_type=mime_type,
        content=content,
      ),
      session,
    )
