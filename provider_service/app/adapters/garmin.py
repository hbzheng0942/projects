from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import httpx

from .common import DownloadFile, ProviderError, normalize_download_file

try:
    from garminconnect import Garmin  # type: ignore
except Exception:  # pragma: no cover
    Garmin = None  # type: ignore


class GarminProvider:
    _ACTIVITY_LIST_URL = "https://connect.garmin.com/activitylist-service/activities/search/activities"
    _DOWNLOAD_ORIGINAL_URL_TMPL = "https://connect.garmin.com/download-service/files/activity/{activity_id}"
    _DOWNLOAD_GPX_URL_TMPL = "https://connect.garmin.com/download-service/export/gpx/activity/{activity_id}"

    def __init__(self, *, is_cn: bool):
        self.is_cn = is_cn

    def _require_lib(self):
        if Garmin is None:
            raise ProviderError("python-garminconnect not installed.", "missing_dependency")

    @staticmethod
    def _is_rate_limited(err: Exception) -> bool:
        s = str(err).lower()
        return "429" in s or "too many requests" in s or "rate limit" in s

    @staticmethod
    def _is_auth_error(err: Exception) -> bool:
        s = str(err).lower()
        return "401" in s or "403" in s or "unauthorized" in s or "forbidden" in s or "token" in s

    @staticmethod
    def _access_token(session: dict) -> str:
        return str(session.get("access_token") or "").strip()

    def _has_access_token(self, session: dict) -> bool:
        return bool(self._access_token(session))

    def _bearer_headers(self, access_token: str, *, accept: str = "application/json, text/plain, */*") -> dict[str, str]:
        return {
            "Authorization": f"Bearer {access_token}",
            "DI-Backend": "connectapi.garmin.com",
            "Accept": accept,
            "User-Agent": "trail-card-local-bridge/1.0",
        }

    async def _list_activities_with_bearer(
        self,
        session: dict,
        start: int,
        limit: int,
    ) -> tuple[list[dict], str | None, dict]:
        access_token = self._access_token(session)
        if not access_token:
            raise ProviderError("Garmin access token missing.", "auth_required", retryable=False)

        params = {"start": str(start), "limit": str(limit)}
        async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
            try:
                res = await client.get(
                    self._ACTIVITY_LIST_URL,
                    params=params,
                    headers=self._bearer_headers(access_token),
                )
            except httpx.HTTPError as err:
                raise ProviderError(f"Garmin activities network error: {err}", "provider_unreachable", retryable=True)

        if res.status_code == 429:
            raise ProviderError("Garmin rate limited request.", "rate_limited", retryable=True)
        if res.status_code in (401, 403):
            raise ProviderError("Garmin access token invalid or expired.", "auth_failed", retryable=True)
        if res.status_code >= 400:
            raise ProviderError(f"Garmin activities failed ({res.status_code}).", "provider_error", retryable=res.status_code >= 500)

        try:
            rows: Any = res.json()
        except ValueError:
            raise ProviderError("Garmin activities returned invalid JSON.", "provider_error")

        if isinstance(rows, dict):
            rows = rows.get("results") or rows.get("summarizedActivitiesExport") or []
        if not isinstance(rows, list):
            raise ProviderError("Garmin activities payload shape invalid.", "provider_error")

        items: list[dict[str, Any]] = []
        for row in rows:
            if not isinstance(row, dict):
                continue
            activity_id = row.get("activityId")
            if not activity_id:
                continue
            start_time = row.get("startTimeGMT") or row.get("startTimeLocal")
            if not start_time:
                start_time = datetime.now(timezone.utc).isoformat()
            distance_m = float(row.get("distance") or 0)
            if distance_m <= 0:
                continue
            items.append(
                {
                    "id": str(activity_id),
                    "title": row.get("activityName") or row.get("activityType", {}).get("typeKey") or f"Garmin {activity_id}",
                    "startTime": start_time,
                    "distanceM": distance_m,
                    "durationS": float(row.get("duration") or 0),
                    "type": str(row.get("activityType", {}).get("typeKey") or "other"),
                }
            )

        next_cursor = str(start + limit) if len(rows) >= limit else None
        return items, next_cursor, session

    async def _download_with_bearer(self, session: dict, activity_id: str) -> tuple[DownloadFile, dict]:
        access_token = self._access_token(session)
        if not access_token:
            raise ProviderError("Garmin access token missing.", "auth_required", retryable=False)

        original_url = self._DOWNLOAD_ORIGINAL_URL_TMPL.format(activity_id=activity_id)
        gpx_url = self._DOWNLOAD_GPX_URL_TMPL.format(activity_id=activity_id)
        headers = self._bearer_headers(access_token, accept="*/*")

        async with httpx.AsyncClient(timeout=30, follow_redirects=True) as client:
            try:
                res = await client.get(original_url, headers=headers)
            except httpx.HTTPError as err:
                raise ProviderError(f"Garmin download network error: {err}", "provider_unreachable", retryable=True)

            if res.status_code in (401, 403):
                raise ProviderError("Garmin access token invalid or expired.", "auth_failed", retryable=True)
            if res.status_code == 429:
                raise ProviderError("Garmin rate limited request.", "rate_limited", retryable=True)

            if res.status_code >= 400 or not res.content:
                res = await client.get(gpx_url, headers=headers)
                if res.status_code in (401, 403):
                    raise ProviderError("Garmin access token invalid or expired.", "auth_failed", retryable=True)
                if res.status_code == 429:
                    raise ProviderError("Garmin rate limited request.", "rate_limited", retryable=True)
                if res.status_code >= 400 or not res.content:
                    raise ProviderError(f"Garmin download failed ({res.status_code}).", "provider_error")
                filename, mime_type, normalized_content = normalize_download_file(
                    default_basename=f"garmin-{activity_id}",
                    file_url=gpx_url,
                    filename_hint=f"garmin-{activity_id}.gpx",
                    content_type=res.headers.get("content-type"),
                    content=res.content,
                )
                return (
                    DownloadFile(
                        filename=filename,
                        mime_type=mime_type,
                        content=normalized_content,
                    ),
                    session,
                )

        filename, mime_type, normalized_content = normalize_download_file(
            default_basename=f"garmin-{activity_id}",
            file_url=original_url,
            filename_hint=f"garmin-{activity_id}.fit",
            content_type=res.headers.get("content-type"),
            content=res.content,
        )
        return (
            DownloadFile(
                filename=filename,
                mime_type=mime_type,
                content=normalized_content,
            ),
            session,
        )

    # ------------------------------------------------------------------
    # Login – 一次登录，保存 token
    # ------------------------------------------------------------------
    async def login(self, username: str, password: str) -> dict:
        self._require_lib()
        try:
            client = Garmin(email=username, password=password, is_cn=self.is_cn)  # type: ignore[misc]
            client.login()  # type: ignore[call-arg]
        except Exception as err:
            if self._is_rate_limited(err):
                raise ProviderError("Garmin rate limited login.", "rate_limited", retryable=True)
            raise ProviderError(f"Garmin login failed: {err}", "auth_failed")

        # 保存 OAuth token，后续复用，避免重复登录触发 429
        token_data = {}
        try:
            token_data = client.garth.dumps()  # type: ignore[attr-defined]
        except Exception:
            pass  # 如果 dumps 失败，降级为每次登录

        return {
            "username": username,
            "password": password,
            "is_cn": self.is_cn,
            "token_data": token_data,
        }

    # ------------------------------------------------------------------
    # _client – 优先复用缓存 token，只在过期时重新登录
    # ------------------------------------------------------------------
    def _client(self, session: dict, *, force_relogin: bool = False):
        self._require_lib()

        # 1. 尝试从缓存 token 恢复（不走 SSO）
        token_data = None if force_relogin else session.get("token_data")
        if token_data:
            try:
                client = Garmin()  # type: ignore
                client.garth.loads(token_data)  # type: ignore[attr-defined]
                return client
            except Exception:
                pass  # token 过期，继续走完整登录

        # 2. 完整 SSO 登录
        try:
            client = Garmin(
                email=session["username"],
                password=session["password"],
                is_cn=self.is_cn,
            )  # type: ignore[misc]
            client.login()  # type: ignore[call-arg]
            try:
                session["token_data"] = client.garth.dumps()  # type: ignore[attr-defined]
            except Exception:
                pass
            return client
        except Exception as err:
            if self._is_rate_limited(err):
                raise ProviderError("Garmin rate limited login.", "rate_limited", retryable=True)
            raise ProviderError(f"Garmin login failed: {err}", "auth_failed")

    # ------------------------------------------------------------------
    # 活动列表
    # ------------------------------------------------------------------
    async def list_activities(self, session: dict, cursor: str | None) -> tuple[list[dict], str | None, dict]:
        start = int(cursor or "0")
        limit = 30
        if self._has_access_token(session):
            return await self._list_activities_with_bearer(session, start, limit)
        try:
            client = self._client(session)
            rows = client.get_activities(start, limit)  # type: ignore[call-arg]
        except Exception as err:
            if self._is_auth_error(err):
                try:
                    client = self._client(session, force_relogin=True)
                    rows = client.get_activities(start, limit)  # type: ignore[call-arg]
                except Exception as err2:
                    if self._is_rate_limited(err2):
                        raise ProviderError("Garmin rate limited request.", "rate_limited", retryable=True)
                    raise ProviderError(f"Garmin activities failed: {err2}", "provider_error")
            else:
                if self._is_rate_limited(err):
                    raise ProviderError("Garmin rate limited request.", "rate_limited", retryable=True)
                raise ProviderError(f"Garmin activities failed: {err}", "provider_error")

        items: list[dict[str, Any]] = []
        for row in rows:
            activity_id = row.get("activityId")
            if not activity_id:
                continue
            start_time = row.get("startTimeGMT") or row.get("startTimeLocal")
            if not start_time:
                start_time = datetime.now(timezone.utc).isoformat()
            distance_m = float(row.get("distance") or 0)
            if distance_m <= 0:
                continue
            items.append(
                {
                    "id": str(activity_id),
                    "title": row.get("activityName") or row.get("activityType", {}).get("typeKey") or f"Garmin {activity_id}",
                    "startTime": start_time,
                    "distanceM": distance_m,
                    "durationS": float(row.get("duration") or 0),
                    "type": str(row.get("activityType", {}).get("typeKey") or "other"),
                }
            )
        next_cursor = str(start + limit) if len(rows) >= limit else None
        return items, next_cursor, session

    # ------------------------------------------------------------------
    # 文件下载
    # ------------------------------------------------------------------
    async def download_activity_file(self, session: dict, activity_id: str) -> tuple[DownloadFile, dict]:
        if self._has_access_token(session):
            return await self._download_with_bearer(session, activity_id)
        content: bytes | None = None
        try:
            client = self._client(session)
            content = client.download_activity(activity_id, dl_fmt="original")  # type: ignore[call-arg]
            if isinstance(content, str):
                content = content.encode("utf-8")
        except Exception as err:
            if self._is_rate_limited(err):
                raise ProviderError("Garmin rate limited request.", "rate_limited", retryable=True)
            if self._is_auth_error(err):
                try:
                    client = self._client(session, force_relogin=True)
                    content = client.download_activity(activity_id, dl_fmt="original")  # type: ignore[call-arg]
                    if isinstance(content, str):
                        content = content.encode("utf-8")
                except Exception as err2:
                    if self._is_rate_limited(err2):
                        raise ProviderError("Garmin rate limited request.", "rate_limited", retryable=True)
            if content is None:
                try:
                    # Fallback to GPX if original export fails.
                    client = self._client(session)
                    content = client.download_activity(activity_id, dl_fmt="gpx")  # type: ignore[call-arg]
                    if isinstance(content, str):
                        content = content.encode("utf-8")
                    filename, mime_type, normalized_content = normalize_download_file(
                        default_basename=f"garmin-{activity_id}",
                        file_url=None,
                        filename_hint=f"garmin-{activity_id}.gpx",
                        content_type="application/gpx+xml",
                        content=content,
                    )
                    return (
                        DownloadFile(
                            filename=filename,
                            mime_type=mime_type,
                            content=normalized_content,
                        ),
                        session,
                    )
                except Exception as err3:
                    if self._is_rate_limited(err3):
                        raise ProviderError("Garmin rate limited request.", "rate_limited", retryable=True)
                    raise ProviderError(f"Garmin download failed: {err3}", "provider_error")
        if content is None:
            raise ProviderError("Garmin download failed: empty content.", "provider_error")
        filename, mime_type, normalized_content = normalize_download_file(
            default_basename=f"garmin-{activity_id}",
            file_url=None,
            filename_hint=f"garmin-{activity_id}.fit",
            content_type="application/octet-stream",
            content=content,
        )
        return (
            DownloadFile(
                filename=filename,
                mime_type=mime_type,
                content=normalized_content,
            ),
            session,
        )
