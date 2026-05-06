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


def _maybe_json(value: Any) -> Any:
  if isinstance(value, str):
    try:
      return json.loads(value)
    except ValueError:
      return value
  return value


def _extract_rows(body: Any) -> list[dict[str, Any]]:
  payload = _maybe_json(body)
  if isinstance(payload, dict):
    payload = _maybe_json(payload.get("data", payload))

  candidates: list[Any] = []
  if isinstance(payload, list):
    candidates = [payload]
  elif isinstance(payload, dict):
    candidates = [
      payload.get("dataList"),
      payload.get("list"),
      payload.get("items"),
      payload.get("rows"),
      payload.get("records"),
      payload.get("data"),
    ]

  for c in candidates:
    c = _maybe_json(c)
    if isinstance(c, list):
      return [row for row in c if isinstance(row, dict)]
  return []


def _parse_distance_m(row: dict[str, Any]) -> float:
  # COROS APIs vary: some use meters, others use km-like fields.
  meter_keys = [
    "distance",
    "distanceM",
    "distanceMeter",
    "distanceInMeter",
    "totalDistance",
  ]
  km_keys = [
    "distanceKm",
    "distanceInKm",
    "totalDistanceKm",
  ]
  for k in meter_keys:
    v = _to_float(row.get(k), 0)
    if v > 0:
      return v
  for k in km_keys:
    v = _to_float(row.get(k), 0)
    if v > 0:
      return v * 1000
  return 0.0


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
    data = body.get("data") if isinstance(body, dict) else body
    if isinstance(data, str):
      try:
        data = json.loads(data)
      except ValueError:
        data = {}
    if not isinstance(data, dict):
      data = {}
    access_token = (
      data.get("accessToken")
      or data.get("access_token")
      or data.get("token")
      or data.get("accessTokenValue")
    )
    user_id = data.get("userId")
    region_id = data.get("regionId")
    print(
      "COROS LOGIN keys:",
      list(data.keys())[:40],
      "token_prefix:",
      str(access_token)[:12] if access_token else None,
    )
    if not access_token:
      raise ProviderError("COROS login response missing access token.", "auth_failed")
    return {
      "access_token": access_token,
      "user_id": user_id,
      "region_id": region_id,
      "username": username,
      "password": password,
    }

  def _auth_headers(self, session: dict) -> dict[str, str]:
    token = session.get("access_token") or ""
    return {
      **self.headers,
      "accessToken": token,
    }

  def _auth_params(self, session: dict, base_params: dict) -> dict:
    token = session.get("access_token") or ""
    user_id = session.get("user_id") or ""
    return {**base_params, "accessToken": token, "userId": user_id}

  async def list_activities(self, session: dict, cursor: str | None) -> tuple[list[dict], str | None, dict]:
    url = self._require(self.activities_url, "activities_url")
    page = int(cursor or "1")
    params = self._auth_params(session, {"size": 20, "pageNumber": page, "modeList": ""})
    print(f"COROS list_activities userId={session.get('user_id')} token_prefix={str(session.get('access_token', ''))[:12]}")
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
      print(f"COROS activities HTTP {res.status_code} body={res.text[:800]}")
      raise ProviderError("COROS activities request failed.", "provider_error")

    body = res.json()
    if isinstance(body, dict):
      result = str(body.get("result") or "")
      if result and result != "0000":
        print(f"COROS activities business error result={result} message={body.get('message')} body={str(body)[:800]}")
        if result == "1019" and session.get("username") and session.get("password"):
          refreshed = await self.login(str(session["username"]), str(session["password"]))
          session.update(refreshed)
          retry_params = self._auth_params(session, {"size": 20, "pageNumber": page, "modeList": ""})
          async with httpx.AsyncClient(timeout=20) as client:
            try:
              retry_res = await client.get(url, params=retry_params, headers=self._auth_headers(session))
            except httpx.HTTPError:
              raise ProviderError("COROS activities request failed.", "network_error", retryable=True)
          if retry_res.status_code >= 400:
            print(f"COROS activities retry HTTP {retry_res.status_code} body={retry_res.text[:800]}")
            raise ProviderError("COROS activities request failed.", "provider_error")
          body = retry_res.json()
          result = str(body.get("result") or "") if isinstance(body, dict) else ""
          if result == "0000":
            d = body.get("data") if isinstance(body, dict) else None
            count = d.get("count") if isinstance(d, dict) else None
            data_list = d.get("dataList") if isinstance(d, dict) else None
            data_list_len = len(data_list) if isinstance(data_list, list) else None
            print(
              f"COROS DEBUG retry_ok result={result} count={count} dataList_len={data_list_len}",
            )
          else:
            msg = body.get("message") if isinstance(body, dict) else "COROS API error"
            code = "auth_required" if result in ("1019", "1004", "401") else "provider_error"
            raise ProviderError(f"COROS error {result}: {msg}", code)
        else:
          msg = body.get("message") or "COROS API error"
          code = "auth_required" if result in ("1019", "1004", "401") else "provider_error"
          raise ProviderError(f"COROS error {result}: {msg}", code)

      d = body.get("data")
      count = d.get("count") if isinstance(d, dict) else None
      data_list = d.get("dataList") if isinstance(d, dict) else None
      data_list_len = len(data_list) if isinstance(data_list, list) else None
      print(
        f"COROS DEBUG result={body.get('result')} message={body.get('message')} "
        f"apiCode={body.get('apiCode')} count={count} dataList_len={data_list_len}"
      )
    else:
      print(f"COROS DEBUG body_type={type(body).__name__}")
    rows = _extract_rows(body)
    items: list[dict] = []
    meta: dict[str, dict] = {}
    for row in rows:
      label_id = str(row.get("labelId") or row.get("id") or "")
      if not label_id:
        continue
      sport_type = _to_int(row.get("sportType") or row.get("type"), 200)
      distance_m = _parse_distance_m(row)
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

    if rows and not items:
      sample = rows[0] if rows else {}
      print(
        f"COROS activities parsed rows={len(rows)} but filtered to 0 items; sample_keys={list(sample.keys())[:30]}",
      )
    if not rows:
      payload = body.get("data") if isinstance(body, dict) else body
      payload = _maybe_json(payload)
      payload_type = type(payload).__name__
      payload_keys = list(payload.keys())[:30] if isinstance(payload, dict) else []
      print(f"COROS activities rows empty; payload_type={payload_type} payload_keys={payload_keys}")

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
    params = self._auth_params(session, {k: v[0] for k, v in query.items()})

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
