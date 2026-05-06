from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
  model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

  supabase_url: str
  supabase_service_role_key: str
  supabase_anon_key: str
  provider_accounts_encryption_key: str

  strava_client_id: str
  strava_client_secret: str
  strava_redirect_uri: str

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


settings = Settings()
