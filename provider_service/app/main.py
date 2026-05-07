from __future__ import annotations

from fastapi import Depends, FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from .adapters.common import ProviderError
from .adapters.registry import get_adapter
from .adapters.strava import StravaError, download_activity_file, exchange_code, list_activities, refresh_token
from .auth import require_user_id
from .config import settings
from .garmin_rate_limiter import acquire_slot, is_garmin_provider, note_rate_limited, note_success, warm_cache
from .provider_accounts import load_provider_session, save_provider_session
from .schemas import ActivitiesResponse, GarminTokenLoginRequest, PasswordLoginRequest, ProviderActivitySummary, StravaExchangeRequest

app = FastAPI(title="TrailSnap Provider Aggregator", version="0.1.0")


@app.on_event("startup")
async def _startup():
    # Pre-warm L1 rate-limiter cache from Supabase so a fresh Render instance
    # immediately honours any active cooldown set by a previous deployment.
    await warm_cache()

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


async def _before_provider_call(user_id: str, provider: str) -> None:
  if is_garmin_provider(provider) and (not settings.local_bridge_mode) and settings.disable_garmin_cloud:
    raise ProviderError(
      "Garmin cloud access disabled on this deployment. Use local bridge / isolated worker.",
      "garmin_cloud_disabled",
      retryable=False,
    )
  if is_garmin_provider(provider):
    await acquire_slot(user_id, provider)


async def _after_provider_success(user_id: str, provider: str) -> None:
  if is_garmin_provider(provider):
    await note_success(user_id, provider)


async def _after_provider_error(user_id: str, provider: str, err: Exception) -> None:
  if (
    is_garmin_provider(provider)
    and isinstance(err, ProviderError)
    and err.code == "rate_limited"
  ):
    await note_rate_limited(user_id, provider)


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
  try:
    await _before_provider_call(user_id, provider)
    session = await adapter.login(body.username, body.password)
    await _after_provider_success(user_id, provider)
    save_provider_session(user_id, provider, session, status="ready")
    return {"ok": True}
  except Exception as err:
    await _after_provider_error(user_id, provider, err)
    _raise_provider_error(err)


@app.post("/providers/{provider}/auth/token")
async def provider_auth_token(
  provider: str,
  body: GarminTokenLoginRequest,
  user_id: str = Depends(require_user_id),
):
  if not is_garmin_provider(provider):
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
    await _before_provider_call(user_id, provider)
    if provider == "strava":
      items, next_cursor, updated = await list_activities(session, cursor)
    else:
      adapter = get_adapter(provider)
      items, next_cursor, updated = await adapter.list_activities(session, cursor)
    await _after_provider_success(user_id, provider)
    save_provider_session(user_id, provider, updated, status="ready")
    model_items = [ProviderActivitySummary.model_validate(item) for item in items]
    return ActivitiesResponse(items=model_items, nextCursor=next_cursor)
  except ValidationError:
    raise HTTPException(
      status_code=500,
      detail={"code": "invalid_provider_payload", "message": "Provider response shape invalid.", "retryable": False},
    )
  except Exception as err:
    await _after_provider_error(user_id, provider, err)
    _raise_provider_error(err)


@app.get("/providers/{provider}/activities/{activity_id}/file")
async def provider_download_file(
  provider: str,
  activity_id: str,
  user_id: str = Depends(require_user_id),
):
  session = _get_session_or_401(user_id, provider)
  try:
    await _before_provider_call(user_id, provider)
    if provider == "strava":
      file_obj, updated = await download_activity_file(session, activity_id)
    else:
      adapter = get_adapter(provider)
      file_obj, updated = await adapter.download_activity_file(session, activity_id)
    await _after_provider_success(user_id, provider)
    save_provider_session(user_id, provider, updated, status="ready")
    headers = {"Content-Disposition": f'attachment; filename="{file_obj.filename}"'}
    return Response(content=file_obj.content, media_type=file_obj.mime_type, headers=headers)
  except Exception as err:
    await _after_provider_error(user_id, provider, err)
    _raise_provider_error(err)
