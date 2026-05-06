from __future__ import annotations

import httpx
from fastapi import Header, HTTPException, status

from .config import settings


async def require_user_id(authorization: str = Header(default="")) -> str:
  if settings.local_bridge_mode:
    return settings.local_bridge_user_id

  if not authorization.startswith("Bearer "):
    raise HTTPException(
      status_code=status.HTTP_401_UNAUTHORIZED,
      detail={"code": "not_authenticated", "message": "Missing bearer token.", "retryable": False},
    )

  token = authorization.removeprefix("Bearer ").strip()
  if not token:
    raise HTTPException(
      status_code=status.HTTP_401_UNAUTHORIZED,
      detail={"code": "not_authenticated", "message": "Empty bearer token.", "retryable": False},
    )

  if not settings.supabase_url or not settings.supabase_anon_key:
    raise HTTPException(
      status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
      detail={"code": "missing_config", "message": "Supabase auth config missing.", "retryable": False},
    )

  url = f"{settings.supabase_url}/auth/v1/user"
  headers = {"Authorization": f"Bearer {token}", "apikey": settings.supabase_anon_key}
  async with httpx.AsyncClient(timeout=12) as client:
    try:
      res = await client.get(url, headers=headers)
    except httpx.HTTPError:
      raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail={"code": "auth_unreachable", "message": "Cannot validate auth token.", "retryable": True},
      )

  if res.status_code != 200:
    raise HTTPException(
      status_code=status.HTTP_401_UNAUTHORIZED,
      detail={"code": "not_authenticated", "message": "Invalid auth token.", "retryable": False},
    )

  body = res.json()
  user_id = body.get("id")
  if not user_id:
    raise HTTPException(
      status_code=status.HTTP_401_UNAUTHORIZED,
      detail={"code": "not_authenticated", "message": "User id missing in token.", "retryable": False},
    )
  return user_id
