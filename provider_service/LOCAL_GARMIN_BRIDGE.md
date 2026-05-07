# Local Garmin Bridge

目标：Garmin 请求从本机 IP 发出，绕开 Render 共享出口风控。

## 1) 前端环境变量

在项目根目录 `.env.local` 增加：

```bash
VITE_PROVIDER_API_BASE_URL=https://<your-render-provider-api>
VITE_GARMIN_LOCAL_API_BASE_URL=http://127.0.0.1:8787
VITE_GARMIN_LOCAL_FIRST=true
VITE_GARMIN_LOCAL_STRICT=true
```

说明：
- `VITE_PROVIDER_API_BASE_URL` 继续给 Strava/iGPSPORT/COROS 等云端走。
- `VITE_GARMIN_LOCAL_STRICT=true` 时，Garmin 只走本地桥，不会回退 Render（彻底切断被拉黑出口）。
- 若关闭 strict（`false`），才会按 `VITE_GARMIN_LOCAL_FIRST` 决定主备回退策略。

## 2) 启动本地 Bridge

```bash
npm run dev:garmin-bridge
```

等价命令：

```bash
cd provider_service
LOCAL_BRIDGE_MODE=true uvicorn app.main:app --host 127.0.0.1 --port 8787
```

## 2.5) 直接注入 access token（绕过账号密码登录）

如果你已经拿到可用 Bearer token，可直接写入本地会话：

```bash
curl -X POST 'http://127.0.0.1:8787/providers/garmin_global/auth/token' \
  -H 'Authorization: Bearer <your-supabase-user-jwt>' \
  -H 'Content-Type: application/json' \
  -d '{
    "accessToken":"<garmin-access-token>",
    "refreshToken":"<optional-garmin-refresh-token>"
  }'
```

说明：
- 本地桥 `LOCAL_BRIDGE_MODE=true` 下，`Authorization` 可填任意非空 Bearer（不会校验 Supabase）。
- 注入后，活动列表/文件下载优先走 Bearer token，不再触发 Garmin SSO 登录。

## 3) 行为

- 本地桥模式下：
  - 不校验 Supabase token；
  - provider 会话存在 `provider_service/.local_provider_accounts.json`；
  - 仅建议用于本机开发/自用。

## 4) 验证

打开第三方导入 -> Garmin 登录 -> 拉活动列表。  
若云端仍 429，本地桥通常可正常登录；若本地也 429，多数是账号短期风控，停 12-24 小时再试。
