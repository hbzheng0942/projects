# TrailSnap Provider Service (FastAPI)

Python aggregation service for third-party imports.

## Deploy to Render

Use `provider_service/render.yaml` via Render Blueprint, or create a Web Service manually:

- Root Directory: `provider_service`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

## Run

```bash
cd provider_service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8787
```

## Required env vars

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`
- `PROVIDER_ACCOUNTS_ENCRYPTION_KEY` (Fernet key)
- `STRAVA_CLIENT_ID`
- `STRAVA_CLIENT_SECRET`
- `STRAVA_REDIRECT_URI`

Provider-specific optional envs:

- `IGPSPORT_LOGIN_URL`
- `IGPSPORT_ACTIVITIES_URL`
- `IGPSPORT_FILE_URL_TEMPLATE` (`{rideId}` placeholder)
- `IGPSPORT_HEADERS_JSON`

- `COROS_LOGIN_URL` or `COROS_CN_LOGIN_URL`
- `COROS_ACTIVITIES_URL` or `COROS_CN_ACTIVITIES_URL`
- `COROS_FILE_URL_TEMPLATE` or `COROS_CN_FILE_URL_TEMPLATE` (supports `{labelId}`, `{sportType}`, `{fileType}`)
- `COROS_HEADERS_JSON` or `COROS_CN_HEADERS_JSON`
- `DISABLE_GARMIN_CLOUD` (`true` 时云端部署直接拒绝 Garmin 请求，避免打到 Render 共享出口)

Supported provider keys:

- `GARMIN_CN`
- `GARMIN_GLOBAL`
- `IGPSPORT`
- `COROS`
