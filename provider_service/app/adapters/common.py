from __future__ import annotations

import gzip
import json
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
import zipfile

import httpx


class ProviderError(Exception):
  def __init__(self, message: str, code: str = "provider_error", retryable: bool = False):
    super().__init__(message)
    self.code = code
    self.retryable = retryable


@dataclass
class DownloadFile:
  filename: str
  mime_type: str
  content: bytes


def parse_headers(raw: str | None) -> dict[str, str]:
  if not raw:
    return {}
  try:
    data = json.loads(raw)
  except Exception:
    return {}
  if not isinstance(data, dict):
    return {}
  return {str(k): str(v) for k, v in data.items()}


SUPPORTED_DOWNLOAD_EXTS = {"fit", "gpx", "tcx", "kml", "xml"}


def strip_query_from_name(raw: str) -> str:
  return Path(raw).name.split("?")[0].split("#")[0]


def sniff_ext_from_content(content: bytes) -> str | None:
  if len(content) >= 12 and content[8:12] == b".FIT":
    return "fit"
  text_head = content[:2048].decode("utf-8", errors="ignore").lstrip().lower()
  if text_head.startswith("<?xml") or text_head.startswith("<"):
    if "<gpx" in text_head:
      return "gpx"
    if "<trainingcenterdatabase" in text_head:
      return "tcx"
    if "<kml" in text_head:
      return "kml"
    return "xml"
  return None


def sniff_ext_from_content_type(content_type: str | None) -> str | None:
  if not content_type:
    return None
  ct = content_type.lower()
  if "gpx" in ct:
    return "gpx"
  if "tcx" in ct:
    return "tcx"
  if "kml" in ct:
    return "kml"
  if "xml" in ct:
    return "xml"
  if "fit" in ct:
    return "fit"
  return None


def _ext_from_url(file_url: str) -> str | None:
  path = urlparse(file_url).path
  name = strip_query_from_name(path)
  suffix = Path(name).suffix.lower().lstrip(".")
  return suffix or None


def maybe_extract_zip(content: bytes) -> tuple[str, bytes] | None:
  if not zipfile.is_zipfile(BytesIO(content)):
    return None
  with zipfile.ZipFile(BytesIO(content)) as zf:
    names = [n for n in zf.namelist() if not n.endswith("/")]
    if not names:
      return None
    preferred = next(
      (n for n in names if Path(n).suffix.lower().lstrip(".") in SUPPORTED_DOWNLOAD_EXTS),
      names[0],
    )
    with zf.open(preferred) as fd:
      extracted = fd.read()
    return strip_query_from_name(preferred), extracted


def maybe_decompress_gzip(content: bytes) -> bytes | None:
  if len(content) < 2 or content[0:2] != b"\x1f\x8b":
    return None
  try:
    return gzip.decompress(content)
  except OSError:
    return None


def normalize_download_file(
  *,
  default_basename: str,
  file_url: str | None,
  filename_hint: str | None,
  content_type: str | None,
  content: bytes,
) -> tuple[str, str, bytes]:
  if filename_hint:
    base_name = strip_query_from_name(filename_hint)
  elif file_url:
    base_name = strip_query_from_name(urlparse(file_url).path)
  else:
    base_name = ""
  if not base_name:
    base_name = default_basename

  normalized_content = content

  extracted_zip = maybe_extract_zip(normalized_content)
  if extracted_zip is not None:
    base_name, normalized_content = extracted_zip
  else:
    decompressed = maybe_decompress_gzip(normalized_content)
    if decompressed:
      normalized_content = decompressed
      if base_name.endswith(".gz"):
        base_name = base_name[:-3]

  ext = Path(base_name).suffix.lower().lstrip(".")
  if ext not in SUPPORTED_DOWNLOAD_EXTS:
    ext = (
      sniff_ext_from_content(normalized_content)
      or sniff_ext_from_content_type(content_type)
      or (_ext_from_url(file_url) if file_url else None)
      or "fit"
    )

  stem = Path(base_name).stem or default_basename
  filename = f"{stem}.{ext}"
  mime_by_ext = {
    "fit": "application/octet-stream",
    "gpx": "application/gpx+xml",
    "tcx": "application/xml",
    "kml": "application/vnd.google-earth.kml+xml",
    "xml": "application/xml",
  }
  mime_type = mime_by_ext.get(ext, content_type or "application/octet-stream")
  return filename, mime_type, normalized_content


class GenericPasswordProvider:
  def __init__(
    self,
    *,
    provider: str,
    login_url: str | None,
    activities_url: str | None,
    file_url_template: str | None,
    headers: dict[str, str] | None = None,
  ):
    self.provider = provider
    self.login_url = login_url
    self.activities_url = activities_url
    self.file_url_template = file_url_template
    self.headers = headers or {}

  def _require(self, value: str | None, name: str) -> str:
    if not value:
      raise ProviderError(f"{self.provider}: missing config {name}", "missing_config")
    return value

  async def login(self, username: str, password: str) -> dict:
    url = self._require(self.login_url, "login_url")
    payload = {"username": username, "password": password}
    async with httpx.AsyncClient(timeout=20) as client:
      try:
        res = await client.post(url, json=payload, headers=self.headers)
      except httpx.HTTPError:
        raise ProviderError("Provider login request failed.", "network_error", retryable=True)
    if res.status_code in (429,):
      raise ProviderError("Provider rate limited login.", "rate_limited", retryable=True)
    if res.status_code >= 400:
      raise ProviderError("Provider login failed.", "auth_failed")
    body = res.json()
    token = body.get("access_token") or body.get("token")
    if not token:
      raise ProviderError("Provider login response missing token.", "auth_failed")
    return {"access_token": token}

  async def list_activities(self, session: dict, cursor: str | None) -> tuple[list[dict], str | None, dict]:
    url = self._require(self.activities_url, "activities_url")
    params: dict[str, Any] = {}
    if cursor:
      params["cursor"] = cursor
    headers = {**self.headers, "Authorization": f"Bearer {session.get('access_token', '')}"}
    async with httpx.AsyncClient(timeout=20) as client:
      try:
        res = await client.get(url, params=params, headers=headers)
      except httpx.HTTPError:
        raise ProviderError("Provider activities request failed.", "network_error", retryable=True)
    if res.status_code in (429,):
      raise ProviderError("Provider rate limited request.", "rate_limited", retryable=True)
    if res.status_code in (401, 403):
      raise ProviderError("Provider auth expired.", "auth_required")
    if res.status_code >= 400:
      raise ProviderError("Provider activities request failed.", "provider_error")

    body = res.json()
    rows = body.get("items") or body.get("data") or []
    items: list[dict] = []
    for row in rows:
      row_id = str(row.get("id") or row.get("activity_id") or "")
      if not row_id:
        continue
      distance_m = float(row.get("distanceM") or row.get("distance") or 0)
      if distance_m <= 0:
        continue
      items.append(
        {
          "id": row_id,
          "title": str(row.get("title") or row.get("name") or f"{self.provider}-{row_id}"),
          "startTime": str(row.get("startTime") or row.get("start_time") or row.get("start_date") or ""),
          "distanceM": distance_m,
          "durationS": float(row.get("durationS") or row.get("duration") or row.get("moving_time") or 0),
          "type": str(row.get("type") or row.get("sport") or "other"),
        }
      )

    next_cursor = body.get("nextCursor") or body.get("next_cursor")
    return items, str(next_cursor) if next_cursor else None, session

  async def download_activity_file(self, session: dict, activity_id: str) -> tuple[DownloadFile, dict]:
    template = self._require(self.file_url_template, "file_url_template")
    url = template.replace("{id}", activity_id)
    headers = {**self.headers, "Authorization": f"Bearer {session.get('access_token', '')}"}
    async with httpx.AsyncClient(timeout=30) as client:
      try:
        res = await client.get(url, headers=headers)
      except httpx.HTTPError:
        raise ProviderError("Provider file request failed.", "network_error", retryable=True)
    if res.status_code in (429,):
      raise ProviderError("Provider rate limited request.", "rate_limited", retryable=True)
    if res.status_code in (401, 403):
      raise ProviderError("Provider auth expired.", "auth_required")
    if res.status_code >= 400:
      raise ProviderError("Provider file request failed.", "provider_error")
    filename, mime_type, content = normalize_download_file(
      default_basename=f"{self.provider}-{activity_id}",
      file_url=url,
      filename_hint=None,
      content_type=res.headers.get("content-type"),
      content=res.content,
    )
    return (
      DownloadFile(
        filename=filename,
        mime_type=mime_type,
        content=content,
      ),
      session,
    )
