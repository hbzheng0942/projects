from __future__ import annotations

from fastapi import Depends, FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from .adapters.common import ProviderError
from .adapters.registry import get_adapter
from .adapters.strava import StravaError, download_activity_file, exchange_code, list_activities, refresh_token
from .auth import require_user_id
from .config import settings
from .provider_accounts import load_provider_session, save_provider_session
from .schemas import ActivitiesResponse, GarminTokenLoginRequest, PasswordLoginRequest, ProviderActivitySummary, StravaExchangeRequest

app = FastAPI(title="TrailSnap Provider Aggregator", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "Content-Type"],
)


def _raise_provider_error(err: Exception):
    if isinstance(err, (ProviderError, StravaError)):
        raise HTTPException(
            status_code=400,
            detail={
                "code": err.code,
                "message": str(err),
                "retryable": err.retryable,
            },
        )
    raise err


def _get_session_or_401(user_id: str, provider: str) -> dict:
    session = load_provider_session(user_id, provider)
    if session is None:
        raise HTTPException(
            status_code=401,
            detail={"code": "auth_required", "message": f"{provider} account not connected.", "retryable": False},
        )
    return session


@app.get("/healthz")
async def health():
    return {"ok": True}


@app.post("/providers/strava/oauth/exchange")
async def strava_oauth_exchange(body: StravaExchangeRequest, user_id: str = Depends(require_user_id)):
    try:
        session = await exchange_code(body.code)
        save_provider_session(user_id, "strava", session, status="ready")
        return {"ok": True}
    except Exception as err:
        _raise_provider_error(err)


@app.post("/providers/strava/oauth/refresh")
async def strava_oauth_refresh(user_id: str = Depends(require_user_id)):
    session = _get_session_or_401(user_id, "strava")
    try:
        refreshed = await refresh_token(session)
        save_provider_session(user_id, "strava", refreshed, status="ready")
        return {"ok": True}
    except Exception as err:
        _raise_provider_error(err)


@app.post("/providers/{provider}/auth/login")
async def provider_auth_login(
    provider: str,
    body: PasswordLoginRequest,
    user_id: str = Depends(require_user_id),
):
    if provider == "strava":
        raise HTTPException(
            status_code=400,
            detail={"code": "invalid_provider", "message": "Strava requires OAuth flow.", "retryable": False},
        )
    try:
        adapter = get_adapter(provider)
    except ValueError as err:
        raise HTTPException(
            status_code=404,
            detail={"code": "provider_not_found", "message": str(err), "retryable": False},
        )
    
    # ── 新增：先尝试刷新已有 token，避免不必要的 SSO 登录触发限流 ──
    existing = load_provider_session(user_id, provider)
    if existing and existing.get("access_token"):
        try:
            refreshed = adapter._refresh_token(dict(existing))
            save_provider_session(user_id, provider, refreshed, status="ready")
            return {"ok": True}
        except Exception:
            pass  # refresh 失败，继续走完整登录
    
    try:
        session = await adapter.login(body.username, body.password)
        save_provider_session(user_id, provider, session, status="ready")
        return {"ok": True}
    except Exception as err:
        _raise_provider_error(err)


@app.post("/providers/{provider}/auth/token")
async def provider_auth_token(
    provider: str,
    body: GarminTokenLoginRequest,
    user_id: str = Depends(require_user_id),
):
    if not provider.startswith("garmin"):
        raise HTTPException(
            status_code=400,
            detail={"code": "invalid_provider", "message": "Token auth is only supported for Garmin providers.", "retryable": False},
        )
    save_provider_session(
        user_id,
        provider,
        {
            "is_cn": provider == "garmin_cn",
            "access_token": body.accessToken,
            "refresh_token": body.refreshToken or "",
            "client_id": "GARMIN_CONNECT_MOBILE_ANDROID_DI_2025Q2",
            "token_source": "manual_bearer",
        },
        status="ready",
    )
    return {"ok": True}


@app.get("/providers/{provider}/activities", response_model=ActivitiesResponse)
async def provider_list_activities(
    provider: str,
    cursor: str | None = Query(default=None),
    user_id: str = Depends(require_user_id),
):
    session = _get_session_or_401(user_id, provider)
    try:
        if provider == "strava":
            items, next_cursor, updated = await list_activities(session, cursor)
        else:
            adapter = get_adapter(provider)
            items, next_cursor, updated = await adapter.list_activities(session, cursor)
        save_provider_session(user_id, provider, updated, status="ready")
        model_items = [ProviderActivitySummary.model_validate(item) for item in items]
        return ActivitiesResponse(items=model_items, nextCursor=next_cursor)
    except ValidationError:
        raise HTTPException(
            status_code=500,
            detail={"code": "invalid_provider_payload", "message": "Provider response shape invalid.", "retryable": False},
        )
    except Exception as err:
        _raise_provider_error(err)


@app.get("/providers/{provider}/activities/{activity_id}/file")
async def provider_download_file(
    provider: str,
    activity_id: str,
    user_id: str = Depends(require_user_id),
):
    session = _get_session_or_401(user_id, provider)
    try:
        if provider == "strava":
            file_obj, updated = await download_activity_file(session, activity_id)
        else:
            adapter = get_adapter(provider)
            file_obj, updated = await adapter.download_activity_file(session, activity_id)
        save_provider_session(user_id, provider, updated, status="ready")
        headers = {"Content-Disposition": f'attachment; filename="{file_obj.filename}"'}
        return Response(content=file_obj.content, media_type=file_obj.mime_type, headers=headers)
    except Exception as err:
        _raise_provider_error(err)