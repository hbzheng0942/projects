# Local Garmin Bridge

目标：Garmin 请求从本机 IP 发出，绕开 Render 共享出口风控。

## 1) 前端环境变量

在项目根目录 `.env.local` 增加：

```bash
VITE_PROVIDER_API_BASE_URL=https://<your-render-provider-api>
VITE_GARMIN_LOCAL_API_BASE_URL=http://127.0.0.1:8787
VITE_GARMIN_LOCAL_FIRST=true
```

说明：
- `VITE_PROVIDER_API_BASE_URL` 继续给 Strava/iGPSPORT/COROS 等云端走。
- Garmin 优先走本地 `127.0.0.1:8787`；本地不可达时自动回退云端。

## 2) 启动本地 Bridge

```bash
npm run dev:garmin-bridge
```

等价命令：

```bash
cd provider_service
LOCAL_BRIDGE_MODE=true uvicorn app.main:app --host 127.0.0.1 --port 8787
```

## 3) 行为

- 本地桥模式下：
  - 不校验 Supabase token；
  - provider 会话存在 `provider_service/.local_provider_accounts.json`；
  - 仅建议用于本机开发/自用。

## 4) 验证

打开第三方导入 -> Garmin 登录 -> 拉活动列表。  
若云端仍 429，本地桥通常可正常登录；若本地也 429，多数是账号短期风控，停 12-24 小时再试。
