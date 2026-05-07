from __future__ import annotations

import asyncio
import base64
import json
import random
import time
from datetime import datetime, timezone
from typing import Any

from curl_cffi import requests as cffi_requests

from .common import DownloadFile, ProviderError, normalize_download_file

# ── Mobile SSO 常量 ──
MOBILE_SSO_CLIENT_ID = "GCM_ANDROID_DARK"
MOBILE_SSO_SERVICE_URL = "https://mobile.integration.garmin.com/gcm/android"
MOBILE_UA = (
    "Mozilla/5.0 (Linux; Android 13; sdk_gphone64_arm64 Build/TE1A.220922.025; wv) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/132.0.0.0 Mobile Safari/537.36"
)

# ── DI OAuth 常量 ──
DI_TOKEN_URL = "https://diauth.garmin.com/di-oauth2-service/oauth/token"
DI_GRANT_TYPE = "https://connectapi.garmin.com/di-oauth2-service/oauth/grant/service_ticket"
DI_CLIENT_IDS = (
    "GARMIN_CONNECT_MOBILE_ANDROID_DI_2025Q2",
    "GARMIN_CONNECT_MOBILE_ANDROID_DI_2024Q4",
    "GARMIN_CONNECT_MOBILE_ANDROID_DI",
)

# ── API 基础 URL ──
API_BASE = "https://connectapi.garmin.com"
CN_API_BASE = "https://connectapi.garmin.cn"
CN_SSO_BASE = "https://sso.garmin.cn"
CN_DI_URL = "https://diauth.garmin.cn/di-oauth2-service/oauth/token"

# ── Cloudflare WAF 反制延迟 ──
LOGIN_DELAY_MIN = 30.0
LOGIN_DELAY_MAX = 45.0


def _native_headers() -> dict:
    return {
        "User-Agent": "GCM-Android-5.23",
        "X-Garmin-User-Agent": (
            "com.garmin.android.apps.connectmobile/5.23; ; "
            "Google/sdk_gphone64_arm64/google; Android/33; Dalvik/2.1.0"
        ),
        "X-Garmin-Paired-App-Version": "10861",
        "X-Garmin-Client-Platform": "Android",
        "X-App-Ver": "10861",
        "X-Lang": "en",
        "X-GCExperience": "GC5",
        "Accept-Language": "en-US,en;q=0.9",
    }


def _build_basic_auth(client_id: str) -> str:
    return "Basic " + base64.b64encode(f"{client_id}:".encode()).decode()


def _token_expires_soon(access_token: str, threshold_s: int = 900) -> bool:
    """检查 token 是否即将过期（默认剩余 < 15 分钟）"""
    try:
        parts = access_token.split(".")
        if len(parts) >= 2:
            payload = json.loads(
                base64.urlsafe_b64decode(parts[1] + "=" * (-len(parts[1]) % 4))
            )
            exp = payload.get("exp")
            if exp and time.time() > (int(exp) - threshold_s):
                return True
    except Exception:
        pass
    return False


class GarminProvider:
    def __init__(self, *, is_cn: bool = False):
        self.is_cn = is_cn
        self._sso_base = CN_SSO_BASE if is_cn else "https://sso.garmin.com"
        self._api_base = CN_API_BASE if is_cn else API_BASE
        self._di_url = CN_DI_URL if is_cn else DI_TOKEN_URL
        # CN SSO 需要配套 .cn 的 service URL
        self._service_url = "https://mobile.integration.garmin.cn/gcm/android" if is_cn else MOBILE_SSO_SERVICE_URL

    # ── 登录 ──

    async def login(self, username: str, password: str) -> dict:
        def _sync_login():
            session = cffi_requests.Session(impersonate="safari")

            # Step 1: GET sign-in page（建立 cookie）
            r = session.get(
                f"{self._sso_base}/mobile/sso/en_US/sign-in",
                params={
                    "clientId": MOBILE_SSO_CLIENT_ID,
                    "service": self._service_url,
                },
                headers={
                    "User-Agent": MOBILE_UA,
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                },
                timeout=30,
            )
            if r.status_code == 429:
                raise ProviderError("Garmin rate limited during GET", "rate_limited", retryable=True)
            if r.status_code >= 400:
                raise ProviderError(f"Garmin SSO GET failed: {r.status_code}", "auth_failed")

            # Step 2: Cloudflare WAF 延迟（必须！）
            time.sleep(random.uniform(LOGIN_DELAY_MIN, LOGIN_DELAY_MAX))

            # Step 3: POST 登录
            r = session.post(
                f"{self._sso_base}/mobile/api/login",
                params={
                    "clientId": MOBILE_SSO_CLIENT_ID,
                    "locale": "en-US",
                    "service": self._service_url,
                },
                headers={
                    "User-Agent": MOBILE_UA,
                    "Accept": "application/json, text/plain, */*",
                    "Content-Type": "application/json",
                    "Origin": self._sso_base,
                },
                json={
                    "username": username,
                    "password": password,
                    "rememberMe": True,
                    "captchaToken": "",
                },
                timeout=30,
            )
            if r.status_code == 429:
                raise ProviderError("Garmin rate limited during login", "rate_limited", retryable=True)
            if r.status_code >= 400:
                raise ProviderError(f"Garmin login POST failed: {r.status_code}", "auth_failed")

            res = r.json()
            resp_type = res.get("responseStatus", {}).get("type")

            if resp_type == "MFA_REQUIRED":
                raise ProviderError("Garmin requires MFA (not yet supported)", "auth_required")
            if resp_type != "SUCCESSFUL":
                msg = res.get("responseStatus", {}).get("message", resp_type)
                raise ProviderError(f"Garmin login rejected: {msg}", "auth_failed")

            service_ticket = res["serviceTicketId"]

            # Step 4: 交换 DI Token
            return self._exchange_ticket(service_ticket)

        try:
            return await asyncio.to_thread(_sync_login)
        except ProviderError:
            raise
        except Exception as err:
            raise ProviderError(f"Garmin login failed: {err}", "auth_failed")

    def _exchange_ticket(self, service_ticket: str) -> dict:
        last_err = ""
        for client_id in DI_CLIENT_IDS:
            try:
                r = cffi_requests.post(
                    self._di_url,
                    headers={
                        **_native_headers(),
                        "Authorization": _build_basic_auth(client_id),
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                    data={
                        "client_id": client_id,
                        "service_ticket": service_ticket,
                        "grant_type": DI_GRANT_TYPE,
                        "service_url": self._service_url,
                    },
                    timeout=30,
                )
                if not r.ok:
                    last_err = f"{client_id}: {r.status_code} {r.text[:200]}"
                    continue
                data = r.json()
                return {
                    "access_token": data["access_token"],
                    "refresh_token": data.get("refresh_token"),
                    "client_id": client_id,
                    "is_cn": self.is_cn,
                }
            except Exception as e:
                last_err = f"{client_id}: {e}"
                continue
        raise ProviderError(f"Garmin DI token exchange failed: {last_err}", "auth_failed")

    # ── Token 刷新 ──

    def _refresh_token(self, session: dict) -> dict:
        refresh_token = session.get("refresh_token")
        client_id = session.get("client_id", DI_CLIENT_IDS[0])
        if not refresh_token:
            raise ProviderError("No refresh token available", "auth_required")

        for cid in [client_id] + [c for c in DI_CLIENT_IDS if c != client_id]:
            try:
                r = cffi_requests.post(
                    self._di_url,
                    headers={
                        **_native_headers(),
                        "Authorization": _build_basic_auth(cid),
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                    data={
                        "grant_type": "refresh_token",
                        "client_id": cid,
                        "refresh_token": refresh_token,
                    },
                    timeout=30,
                )
                if not r.ok:
                    continue
                data = r.json()
                session["access_token"] = data["access_token"]
                session["refresh_token"] = data.get("refresh_token", refresh_token)
                session["client_id"] = cid
                return session
            except Exception:
                continue
        raise ProviderError("Garmin token refresh failed", "auth_required")

    def _ensure_token(self, session: dict) -> dict:
        if _token_expires_soon(session.get("access_token", "")):
            try:
                return self._refresh_token(session)
            except ProviderError:
                pass
        return session

    # ── 活动列表 ──

    async def list_activities(
        self, session: dict, cursor: str | None
    ) -> tuple[list[dict], str | None, dict]:
        def _sync_list():
            updated = self._ensure_token(session)
            token = updated["access_token"]

            headers = {**_native_headers(), "Authorization": f"Bearer {token}", "Accept": "application/json"}
            start = int(cursor or "0")
            limit = 30

            r = cffi_requests.get(
                f"{self._api_base}/activitylist-service/activities/search/activities",
                params={"start": str(start), "limit": str(limit)},
                headers=headers,
                timeout=30,
            )

            if r.status_code == 401:
                updated = self._refresh_token(updated)
                headers["Authorization"] = f"Bearer {updated['access_token']}"
                r = cffi_requests.get(
                    f"{self._api_base}/activitylist-service/activities/search/activities",
                    params={"start": str(start), "limit": str(limit)},
                    headers=headers,
                    timeout=30,
                )

            if r.status_code == 429:
                raise ProviderError("Garmin rate limited", "rate_limited", retryable=True)
            if r.status_code >= 400:
                raise ProviderError(f"Garmin activities failed: {r.status_code}", "provider_error")

            rows = r.json()
            items: list[dict[str, Any]] = []
            for row in rows:
                activity_id = row.get("activityId")
                if not activity_id:
                    continue
                distance = float(row.get("distance") or 0)
                if distance <= 0:
                    continue
                start_time = row.get("startTimeGMT") or row.get("startTimeLocal") or datetime.now(timezone.utc).isoformat()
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
            return items, next_cursor, updated

        try:
            return await asyncio.to_thread(_sync_list)
        except ProviderError:
            raise
        except Exception as err:
            raise ProviderError(f"Garmin activities failed: {err}", "provider_error")

    # ── 文件下载 ──

    async def download_activity_file(
        self, session: dict, activity_id: str
    ) -> tuple[DownloadFile, dict]:
        def _sync_download():
            updated = self._ensure_token(session)
            token = updated["access_token"]
            headers = {**_native_headers(), "Authorization": f"Bearer {token}", "Accept": "*/*"}

            # 先尝试 FIT（原始格式）
            r = cffi_requests.get(
                f"{self._api_base}/download-service/files/activity/{activity_id}",
                headers=headers,
                timeout=60,
            )

            if r.status_code == 401:
                updated = self._refresh_token(updated)
                headers["Authorization"] = f"Bearer {updated['access_token']}"
                r = cffi_requests.get(
                    f"{self._api_base}/download-service/files/activity/{activity_id}",
                    headers=headers,
                    timeout=60,
                )

            if r.status_code >= 400:
                # 回退到 GPX
                r = cffi_requests.get(
                    f"{self._api_base}/download-service/export/gpx/activity/{activity_id}",
                    headers=headers,
                    timeout=60,
                )
                if r.status_code >= 400:
                    raise ProviderError(f"Garmin download failed: {r.status_code}", "provider_error")
                filename, mime_type, content = normalize_download_file(
                    default_basename=f"garmin-{activity_id}",
                    file_url=f"{self._api_base}/download-service/export/gpx/activity/{activity_id}",
                    filename_hint=None,
                    content_type=r.headers.get("content-type"),
                    content=r.content,
                )
                return DownloadFile(filename=filename, mime_type=mime_type, content=content), updated

            filename, mime_type, content = normalize_download_file(
                default_basename=f"garmin-{activity_id}",
                file_url=f"{self._api_base}/download-service/files/activity/{activity_id}",
                filename_hint=None,
                content_type=r.headers.get("content-type"),
                content=r.content,
            )
            return DownloadFile(filename=filename, mime_type=mime_type, content=content), updated

        try:
            return await asyncio.to_thread(_sync_download)
        except ProviderError:
            raise
        except Exception as err:
            raise ProviderError(f"Garmin download failed: {err}", "provider_error")