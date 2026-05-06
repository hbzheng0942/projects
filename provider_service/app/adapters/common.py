from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any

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
      items.append(
        {
          "id": row_id,
          "title": str(row.get("title") or row.get("name") or f"{self.provider}-{row_id}"),
          "startTime": str(row.get("startTime") or row.get("start_time") or row.get("start_date") or ""),
          "distanceM": float(row.get("distanceM") or row.get("distance") or 0),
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
    return (
      DownloadFile(
        filename=f"{self.provider}-{activity_id}.fit",
        mime_type=res.headers.get("content-type", "application/octet-stream"),
        content=res.content,
      ),
      session,
    )

