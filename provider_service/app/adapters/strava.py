from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from io import StringIO
from typing import Any

import gpxpy.gpx
import httpx

from ..config import settings
from .common import normalize_download_file

STRAVA_API = "https://www.strava.com/api/v3"


class StravaError(Exception):
  def __init__(self, message: str, code: str = "strava_error", retryable: bool = False):
    super().__init__(message)
    self.code = code
    self.retryable = retryable


@dataclass
class DownloadFile:
  filename: str
  mime_type: str
  content: bytes


async def exchange_code(code: str) -> dict:
  if not settings.strava_client_id or not settings.strava_client_secret:
    raise StravaError("Missing Strava OAuth config.", "missing_config")
  payload = {
    "client_id": settings.strava_client_id,
    "client_secret": settings.strava_client_secret,
    "code": code,
    "grant_type": "authorization_code",
  }
  async with httpx.AsyncClient(timeout=20) as client:
    res = await client.post("https://www.strava.com/oauth/token", data=payload)
  if res.status_code != 200:
    raise StravaError("Failed to exchange Strava OAuth code.", "oauth_exchange_failed")
  body = res.json()
  return {
    "access_token": body["access_token"],
    "refresh_token": body["refresh_token"],
    "expires_at": body["expires_at"],
    "athlete_id": body.get("athlete", {}).get("id"),
  }


async def refresh_token(session: dict) -> dict:
  if not settings.strava_client_id or not settings.strava_client_secret:
    raise StravaError("Missing Strava OAuth config.", "missing_config")
  payload = {
    "client_id": settings.strava_client_id,
    "client_secret": settings.strava_client_secret,
    "grant_type": "refresh_token",
    "refresh_token": session["refresh_token"],
  }
  async with httpx.AsyncClient(timeout=20) as client:
    res = await client.post("https://www.strava.com/oauth/token", data=payload)
  if res.status_code != 200:
    raise StravaError("Failed to refresh Strava token.", "oauth_refresh_failed", retryable=False)
  body = res.json()
  session.update(
    {
      "access_token": body["access_token"],
      "refresh_token": body["refresh_token"],
      "expires_at": body["expires_at"],
    }
  )
  return session


async def ensure_token(session: dict) -> dict:
  expires_at = int(session.get("expires_at", 0))
  if expires_at > 0:
    expires_dt = datetime.fromtimestamp(expires_at, tz=timezone.utc)
    if expires_dt - datetime.now(timezone.utc) > timedelta(minutes=2):
      return session
  return await refresh_token(session)


async def _api_get(path: str, token: str, params: dict[str, Any] | None = None) -> httpx.Response:
  headers = {"Authorization": f"Bearer {token}"}
  async with httpx.AsyncClient(timeout=20) as client:
    return await client.get(f"{STRAVA_API}{path}", params=params, headers=headers)


async def list_activities(session: dict, cursor: str | None) -> tuple[list[dict], str | None, dict]:
  session = await ensure_token(session)
  page = int(cursor or "1")
  res = await _api_get(
    "/athlete/activities",
    session["access_token"],
    params={"page": page, "per_page": 30},
  )
  if res.status_code == 429:
    raise StravaError("Strava rate limited request.", "rate_limited", retryable=True)
  if res.status_code == 401:
    raise StravaError("Strava token unauthorized.", "auth_required")
  if res.status_code != 200:
    raise StravaError(f"Failed to list Strava activities ({res.status_code}).", "strava_list_failed")
  rows = res.json()
  items = []
  for r in rows:
    distance_m = float(r.get("distance") or 0)
    if distance_m <= 0:
      continue
    items.append(
      {
        "id": str(r["id"]),
        "title": r.get("name") or f"Strava Activity {r['id']}",
        "startTime": r.get("start_date") or datetime.now(timezone.utc).isoformat(),
        "distanceM": distance_m,
        "durationS": float(r.get("moving_time") or 0),
        "type": str(r.get("sport_type") or r.get("type") or "other"),
      }
    )
  next_cursor = str(page + 1) if len(rows) >= 30 else None
  return items, next_cursor, session


def _stream_to_gpx(title: str, stream_body: dict) -> bytes:
  latlng = stream_body.get("latlng", {}).get("data") or []
  altitude = stream_body.get("altitude", {}).get("data") or []
  time_data = stream_body.get("time", {}).get("data") or []
  if not latlng:
    raise StravaError("No GPS streams in this activity.", "no_track_data")

  gpx = gpxpy.gpx.GPX()
  trk = gpxpy.gpx.GPXTrack(name=title)
  gpx.tracks.append(trk)
  seg = gpxpy.gpx.GPXTrackSegment()
  trk.segments.append(seg)

  for idx, point in enumerate(latlng):
    lat, lng = point[0], point[1]
    ele = altitude[idx] if idx < len(altitude) else None
    point_time = None
    if idx < len(time_data):
      point_time = datetime.now(timezone.utc) + timedelta(seconds=int(time_data[idx]))
    seg.points.append(
      gpxpy.gpx.GPXTrackPoint(
        latitude=lat,
        longitude=lng,
        elevation=ele,
        time=point_time,
      )
    )

  out = StringIO()
  out.write(gpx.to_xml())
  return out.getvalue().encode("utf-8")


async def download_activity_file(session: dict, activity_id: str) -> tuple[DownloadFile, dict]:
  session = await ensure_token(session)
  token = session["access_token"]

  # Prefer "Export Original" endpoint. If blocked, fallback to streams -> GPX.
  async with httpx.AsyncClient(timeout=30) as client:
    res_original = await client.get(
      f"https://www.strava.com/activities/{activity_id}/export_original",
      headers={"Authorization": f"Bearer {token}"},
    )

  if res_original.status_code == 200 and res_original.content:
    filename, mime_type, content = normalize_download_file(
      default_basename=f"strava-{activity_id}",
      file_url=f"https://www.strava.com/activities/{activity_id}/export_original",
      filename_hint=f"strava-{activity_id}.fit",
      content_type=res_original.headers.get("content-type"),
      content=res_original.content,
    )
    return (
      DownloadFile(
        filename=filename,
        mime_type=mime_type,
        content=content,
      ),
      session,
    )

  streams = await _api_get(
    f"/activities/{activity_id}/streams",
    token,
    params={"keys": "latlng,time,altitude", "key_by_type": "true"},
  )
  if streams.status_code == 429:
    raise StravaError("Strava rate limited request.", "rate_limited", retryable=True)
  if streams.status_code != 200:
    raise StravaError("Failed to fetch Strava activity streams.", "strava_streams_failed")

  detail = await _api_get(f"/activities/{activity_id}", token)
  if detail.status_code != 200:
    title = f"strava-{activity_id}"
  else:
    title = detail.json().get("name") or f"strava-{activity_id}"

  gpx_bytes = _stream_to_gpx(title, streams.json())
  filename, mime_type, content = normalize_download_file(
    default_basename=f"strava-{activity_id}",
    file_url=None,
    filename_hint=f"{title}.gpx".replace("/", "-"),
    content_type="application/gpx+xml",
    content=gpx_bytes,
  )
  return (
    DownloadFile(
      filename=filename,
      mime_type=mime_type,
      content=content,
    ),
    session,
  )
