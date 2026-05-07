from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
  model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

  supabase_url: str | None = None
  supabase_service_role_key: str | None = None
  supabase_anon_key: str | None = None
  provider_accounts_encryption_key: str | None = None

  strava_client_id: str | None = None
  strava_client_secret: str | None = None
  strava_redirect_uri: str | None = None

  # Local bridge mode: bypass Supabase validation/storage and keep provider sessions locally.
  local_bridge_mode: bool = False
  local_bridge_user_id: str = "local-bridge-user"
  local_provider_sessions_file: str = ".local_provider_accounts.json"

  # Generic endpoints for reversible providers.
  igpsport_login_url: str | None = None
  coros_login_url: str | None = None
  coros_cn_login_url: str | None = None

  igpsport_activities_url: str | None = None
  coros_activities_url: str | None = None
  coros_cn_activities_url: str | None = None

  igpsport_file_url_template: str | None = None
  coros_file_url_template: str | None = None
  coros_cn_file_url_template: str | None = None

  igpsport_headers_json: str | None = None
  coros_headers_json: str | None = None
  coros_cn_headers_json: str | None = None

  # Garmin anti-burst controls (seconds).
  garmin_global_min_interval_seconds: float = 2.0
  garmin_user_min_interval_seconds: float = 4.0
  garmin_cooldown_base_seconds: float = 120.0
  garmin_cooldown_max_seconds: float = 1800.0
  # L1 cache TTL for rate-limiter state fetched from Supabase.
  # Keep short so a cooldown set on one instance propagates quickly to others.
  garmin_cache_ttl_seconds: float = 5.0
  # Safety switch: when enabled, cloud deployments reject Garmin endpoints.
  # Use with local bridge or isolated worker to avoid shared-egress blocking.
  disable_garmin_cloud: bool = False


settings = Settings()
