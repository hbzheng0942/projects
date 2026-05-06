from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from .common import DownloadFile, ProviderError

try:
  from garminconnect import Garmin  # type: ignore
except Exception:  # pragma: no cover
  Garmin = None  # type: ignore


class GarminProvider:
  def __init__(self, *, is_cn: bool):
    self.is_cn = is_cn

  def _require_lib(self):
    if Garmin is None:
      raise ProviderError("python-garminconnect not installed.", "missing_dependency")

  async def login(self, username: str, password: str) -> dict:
    self._require_lib()
    try:
      client = Garmin(email=username, password=password, is_cn=self.is_cn)  # type: ignore[misc]
      client.login()  # type: ignore[call-arg]
    except Exception as err:
      raise ProviderError(f"Garmin login failed: {err}", "auth_failed")

    # We persist credentials locally in encrypted session payload.
    return {"username": username, "password": password, "is_cn": self.is_cn}

  def _client(self, session: dict):
    self._require_lib()
    client = Garmin(
      email=session["username"],
      password=session["password"],
      is_cn=self.is_cn,
    )  # type: ignore[misc]
    client.login()  # type: ignore[call-arg]
    return client

  async def list_activities(self, session: dict, cursor: str | None) -> tuple[list[dict], str | None, dict]:
    start = int(cursor or "0")
    limit = 30
    try:
      client = self._client(session)
      rows = client.get_activities(start, limit)  # type: ignore[call-arg]
    except Exception as err:
      raise ProviderError(f"Garmin activities failed: {err}", "provider_error")

    items: list[dict[str, Any]] = []
    for row in rows:
      activity_id = row.get("activityId")
      if not activity_id:
        continue
      start_time = row.get("startTimeGMT") or row.get("startTimeLocal")
      if not start_time:
        start_time = datetime.now(timezone.utc).isoformat()
      items.append(
        {
          "id": str(activity_id),
          "title": row.get("activityName") or row.get("activityType", {}).get("typeKey") or f"Garmin {activity_id}",
          "startTime": start_time,
          "distanceM": float(row.get("distance") or 0),
          "durationS": float(row.get("duration") or 0),
          "type": str(row.get("activityType", {}).get("typeKey") or "other"),
        }
      )

    next_cursor = str(start + limit) if len(rows) >= limit else None
    return items, next_cursor, session

  async def download_activity_file(self, session: dict, activity_id: str) -> tuple[DownloadFile, dict]:
    try:
      client = self._client(session)
      content = client.download_activity(activity_id, dl_fmt="original")  # type: ignore[call-arg]
      if isinstance(content, str):
        content = content.encode("utf-8")
    except Exception:
      try:
        # Fallback to GPX if original export fails.
        content = client.download_activity(activity_id, dl_fmt="gpx")  # type: ignore[call-arg]
        if isinstance(content, str):
          content = content.encode("utf-8")
        return (
          DownloadFile(
            filename=f"garmin-{activity_id}.gpx",
            mime_type="application/gpx+xml",
            content=content,
          ),
          session,
        )
      except Exception as err:
        raise ProviderError(f"Garmin download failed: {err}", "provider_error")

    return (
      DownloadFile(
        filename=f"garmin-{activity_id}.fit",
        mime_type="application/octet-stream",
        content=content,
      ),
      session,
    )

