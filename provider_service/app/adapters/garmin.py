from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from .common import DownloadFile, ProviderError, normalize_download_file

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

    @staticmethod
    def _is_rate_limited(err: Exception) -> bool:
        s = str(err).lower()
        return "429" in s or "too many requests" in s or "rate limit" in s

    @staticmethod
    def _is_auth_error(err: Exception) -> bool:
        s = str(err).lower()
        return "401" in s or "403" in s or "unauthorized" in s or "forbidden" in s or "token" in s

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
