from __future__ import annotations

from supabase import create_client

from .config import settings
from .security import decrypt_payload, encrypt_payload


supabase = create_client(settings.supabase_url, settings.supabase_service_role_key)


def _region_for_provider(provider: str) -> str | None:
  if provider == "garmin_cn":
    return "cn"
  if provider == "garmin_global":
    return "global"
  return None


def save_provider_session(user_id: str, provider: str, payload: dict, status: str = "ready") -> None:
  row = {
    "user_id": user_id,
    "provider": provider,
    "region": _region_for_provider(provider),
    "encrypted_payload": encrypt_payload(payload),
    "status": status,
  }
  supabase.table("provider_accounts").upsert(
    row,
    on_conflict="user_id,provider,region",
  ).execute()


def load_provider_session(user_id: str, provider: str) -> dict | None:
  region = _region_for_provider(provider)
  query = supabase.table("provider_accounts").select("*").eq("user_id", user_id).eq("provider", provider)
  if region is None:
    query = query.is_("region", "null")
  else:
    query = query.eq("region", region)
  result = query.limit(1).execute()
  if not result.data:
    return None
  row = result.data[0]
  encrypted_payload = row.get("encrypted_payload")
  if not encrypted_payload:
    return None
  return decrypt_payload(encrypted_payload)

