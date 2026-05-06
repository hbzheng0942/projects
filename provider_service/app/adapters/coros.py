from __future__ import annotations

import json
import hashlib
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse, parse_qs

import httpx

from ..config import settings
from .common import DownloadFile, ProviderError, normalize_download_file, parse_headers


def _to_iso(value: Any) -> str:
  s = str(value or "").strip()
  if not s:
    return datetime.now(timezone.utc).isoformat()
  if s.isdigit() and len(s) == 8:
    try:
      return datetime.strptime(s, "%Y%m%d").replace(tzinfo=timezone.utc).isoformat()
    except ValueError:
      return s
  for fmt in ("%Y-%m-%d", "%Y-%m-%d %H:%M:%S"):
    try:
      return datetime.strptime(s, fmt).replace(tzinfo=timezone.utc).isoformat()
    except ValueError:
      continue
  return s


def _to_float(value: Any, default: float = 0.0) -> float:
  try:
    if value is None:
      return default
    if isinstance(value, bool):
      return default
    return float(value)
  except (TypeError, ValueError):
    return default


def _to_int(value: Any, default: int = 0) -> int:
  try:
    if value is None:
      return default
    if isinstance(value, bool):
      return default
    return int(float(value))
  except (TypeError, ValueError):
    return default


class CorosProvider:
  def __init__(self):
    self.login_url = settings.coros_login_url or settings.coros_cn_login_url
    self.activities_url = settings.coros_activities_url or settings.coros_cn_activities_url
    self.file_url_template = settings.coros_file_url_template or settings.coros_cn_file_url_template
    self.headers = parse_headers(settings.coros_headers_json or settings.coros_cn_headers_json)

  def _require(self, value: str | None, name: str) -> str:
    if not value:
      raise ProviderError(f"coros: missing config {name}", "missing_config")
    return value

  async def login(self, username: str, password: str) -> dict:
    url = self._require(self.login_url, "login_url")
    payload = {
      "account": username,
      "accountType": 2,
      "pwd": hashlib.md5(password.encode("utf-8")).hexdigest(),
    }
    async with httpx.AsyncClient(timeout=20) as client:
      try:
        res = await client.post(url, json=payload, headers=self.headers)
      except httpx.HTTPError:
        raise ProviderError("COROS login request failed.", "network_error", retryable=True)
    if res.status_code == 429:
      raise ProviderError("COROS rate limited login.", "rate_limited", retryable=True)
    if res.status_code >= 400:
      raise ProviderError("COROS login failed.", "auth_failed")
    body = res.json()
    print(f"COROS DEBUG body_keys={list(body.keys()) if isinstance(body, dict) else type(body).__name__} data_type={type(data).__name__} data_keys={list(data.keys()) if isinstance(data, dict) else 'N/A'} data_sample={str(data)[:500]}")
    access_token = data.get("accessToken") or data.get("token")
    user_id = data.get("userId")
    if not access_token:
      raise ProviderError("COROS login response missing access token.", "auth_failed")
    return {"access_token": access_token, "user_id": user_id}

  def _auth_headers(self, session: dict) -> dict[str, str]:
    token = session.get("access_token") or ""
    return {
      **self.headers,
      "accesstoken": token,
      "Cookie": f"CPL-coros-token={token}; CPL-coros-region=2",
    }

  async def list_activities(self, session: dict, cursor: str | None) -> tuple[list[dict], str | None, dict]:
    url = self._require(self.activities_url, "activities_url")
    page = int(cursor or "1")
    params = {"size": 20, "pageNumber": page, "modeList": ""}
    async with httpx.AsyncClient(timeout=20) as client:
      try:
        res = await client.get(url, params=params, headers=self._auth_headers(session))
      except httpx.HTTPError:
        raise ProviderError("COROS activities request failed.", "network_error", retryable=True)
    if res.status_code == 429:
      raise ProviderError("COROS rate limited request.", "rate_limited", retryable=True)
    if res.status_code in (401, 403):
      raise ProviderError("COROS auth expired.", "auth_required")
    if res.status_code >= 400:
      raise ProviderError("COROS activities request failed.", "provider_error")

    body = res.json()
    data = body.get("data") if isinstance(body, dict) else body
    if isinstance(data, str):
      try:
        data = json.loads(data)
      except ValueError:
        data = []

    if isinstance(data, dict):
      rows_raw = data.get("dataList") or data.get("list") or data.get("items") or data.get("rows") or data.get("records") or []
      rows_raw = data
    else:
      rows_raw = []

    if isinstance(rows_raw, str):
      try:
        rows_raw = json.loads(rows_raw)
      except ValueError:
        rows_raw = []

    rows: list[dict[str, Any]] = [row for row in rows_raw if isinstance(row, dict)]
    items: list[dict] = []
    meta: dict[str, dict] = {}
    for row in rows:
      label_id = str(row.get("labelId") or row.get("id") or "")
      if not label_id:
        continue
      sport_type = _to_int(row.get("sportType") or row.get("type"), 200)
      distance_m = _to_float(row.get("distance"), 0)
      if distance_m <= 0:
        continue
      items.append(
        {
          "id": label_id,
          "title": str(row.get("name") or row.get("title") or f"COROS {label_id}"),
          "startTime": _to_iso(row.get("date") or row.get("startTime")),
          "distanceM": distance_m,
          "durationS": _to_float(row.get("totalTime") or row.get("workoutTime"), 0),
          "type": str(sport_type),
        }
      )
      meta[label_id] = {"sportType": sport_type}

    session["activity_meta"] = {**(session.get("activity_meta") or {}), **meta}
    has_more = len(rows) >= 20
    next_cursor = str(page + 1) if has_more else None
    return items, next_cursor, session

  async def download_activity_file(self, session: dict, activity_id: str) -> tuple[DownloadFile, dict]:
    template = self._require(self.file_url_template, "file_url_template")
    sport_type = int((session.get("activity_meta") or {}).get(activity_id, {}).get("sportType", 200))
    file_type = 4
    url = (
      template
      .replace("{labelId}", activity_id)
      .replace("{id}", activity_id)
      .replace("{sportType}", str(sport_type))
      .replace("{fileType}", str(file_type))
    )
    parsed = urlparse(url)
    query = parse_qs(parsed.query)
    if not query:
      query = {"labelId": [activity_id], "sportType": [str(sport_type)], "fileType": [str(file_type)]}

    base_url = f"{parsed.scheme}://{parsed.netloc}{parsed.path}"
    params = {k: v[0] for k, v in query.items()}

    async with httpx.AsyncClient(timeout=30) as client:
      try:
        res = await client.post(base_url, params=params, content=b"", headers=self._auth_headers(session))
      except httpx.HTTPError:
        raise ProviderError("COROS file request failed.", "network_error", retryable=True)
    if res.status_code == 429:
      raise ProviderError("COROS rate limited request.", "rate_limited", retryable=True)
    if res.status_code in (401, 403):
      raise ProviderError("COROS auth expired.", "auth_required")
    if res.status_code >= 400:
      raise ProviderError("COROS file request failed.", "provider_error")

    body = res.json()
    file_url = body.get("data", {}).get("fileUrl") or body.get("data") or body.get("fileUrl")
    if not isinstance(file_url, str) or not file_url:
      raise ProviderError("COROS file URL missing.", "provider_error")

    async with httpx.AsyncClient(timeout=60) as client:
      try:
        file_res = await client.get(file_url)
      except httpx.HTTPError:
        raise ProviderError("COROS file download failed.", "network_error", retryable=True)
    if file_res.status_code >= 400:
      raise ProviderError("COROS file download failed.", "provider_error")

    filename, mime_type, content = normalize_download_file(
      default_basename=f"coros-{activity_id}",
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
