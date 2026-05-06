from __future__ import annotations

import json
from pathlib import Path

from supabase import create_client

from .config import settings


def _region_for_provider(provider: str) -> str | None:
  if provider == "garmin_cn":
    return "cn"
  if provider == "garmin_global":
    return "global"
  if provider == "coros":
    return "cn"
  return None


def _local_key(user_id: str, provider: str, region: str | None) -> str:
  return f"{user_id}::{provider}::{region or 'null'}"


def _local_sessions_path() -> Path:
  return Path(settings.local_provider_sessions_file).expanduser()


def _read_local_rows() -> dict[str, dict]:
  path = _local_sessions_path()
  if not path.exists():
    return {}
  try:
    data = json.loads(path.read_text(encoding="utf-8"))
  except Exception:
    return {}
  if not isinstance(data, dict):
    return {}
  out: dict[str, dict] = {}
  for k, v in data.items():
    if isinstance(k, str) and isinstance(v, dict):
      out[k] = v
  return out


def _write_local_rows(rows: dict[str, dict]) -> None:
  path = _local_sessions_path()
  path.parent.mkdir(parents=True, exist_ok=True)
  path.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def _create_supabase_client():
  if not settings.supabase_url or not settings.supabase_service_role_key:
    raise RuntimeError("Missing supabase config for provider_accounts.")
  return create_client(settings.supabase_url, settings.supabase_service_role_key)


def save_provider_session(user_id: str, provider: str, payload: dict, status: str = "ready") -> None:
  region = _region_for_provider(provider)
  if settings.local_bridge_mode:
    rows = _read_local_rows()
    rows[_local_key(user_id, provider, region)] = {
      "payload": payload,
      "status": status,
    }
    _write_local_rows(rows)
    return

  from .security import encrypt_payload

  row = {
    "user_id": user_id,
    "provider": provider,
    "region": region,
    "encrypted_payload": encrypt_payload(payload),
    "status": status,
  }
  supabase = _create_supabase_client()
  supabase.table("provider_accounts").upsert(
    row,
    on_conflict="user_id,provider,region",
  ).execute()


def load_provider_session(user_id: str, provider: str) -> dict | None:
  region = _region_for_provider(provider)
  if settings.local_bridge_mode:
    rows = _read_local_rows()
    row = rows.get(_local_key(user_id, provider, region))
    if not row:
      return None
    payload = row.get("payload")
    return payload if isinstance(payload, dict) else None

  from .security import decrypt_payload

  supabase = _create_supabase_client()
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
