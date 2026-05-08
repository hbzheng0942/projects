import { useCallback, useEffect, useMemo, useState } from 'react'
import { useFileUpload } from '../../hooks/useFileUpload'
import { useStore } from '../../store'
import { useAuth } from '../../lib/auth/AuthProvider'
import {
  ProviderApiError,
  createStravaAuthorizeUrl,
  downloadProviderActivityFile,
  exchangeStravaCode,
  listProviderActivities,
  loginProvider,
  refreshStravaToken,
} from '../../lib/import/client'
import { clearCredentials, loadSavedCredentials, saveCredentials } from '../../lib/import/credentials'
import type { ProviderActivitySummary, ProviderId, ProviderStatus } from '../../lib/import/types'

type Step = 'source' | 'auth' | 'activities'

const STRAVA_STATE_KEY = 'trailsnap.import.strava.oauth_state'
const STRAVA_TEMP_UNAVAILABLE = true
const STRAVA_TEMP_HINT = '正在加急申请 Strava API 额度中，先说声 sorry 🥹💚'

const PROVIDERS: Array<{ id: ProviderId; label: string; auth: 'oauth' | 'password' }> = [
  { id: 'strava', label: 'Strava', auth: 'oauth' },
  { id: 'garmin_cn', label: 'Garmin Connect 中国', auth: 'password' },
  { id: 'garmin_global', label: 'Garmin Connect 国际', auth: 'password' },
  { id: 'igpsport', label: 'iGPSPORT', auth: 'password' },
  { id: 'coros', label: 'COROS 高驰', auth: 'password' },
]

const STATUS_LABELS: Record<ProviderStatus, string> = {
  ready: 'Ready',
  auth_required: 'Auth required',
  unavailable: 'Unavailable',
  rate_limited: 'Rate limited',
}

const IMPORT_NOTICE =
  '点击登录，即表示您同意授权本应用访问您的运动数据。本功能未获得平台官方授权，采用模拟登录方式，存在账号风控、封禁、接口失效风险。账号信息会存储在当前浏览器本地。若有疑虑，请勿使用此功能。'

const PROVIDER_ICON_SRC: Record<ProviderId, string> = {
  strava: '/provider-icons/strava.jpg',
  garmin_cn: '/provider-icons/garmin-connect.jpg',
  garmin_global: '/provider-icons/garmin-connect.jpg',
  igpsport: '/provider-icons/igpsport.jpg',
  coros: '/provider-icons/coros.jpg',
}

interface ThirdPartyImportDialogProps {
  open: boolean
  onClose: () => void
  onSingleSuccess: () => void
  onMultiSuccess: () => void
}

function fmtDistance(meters: number) {
  return `${(meters / 1000).toFixed(2)} km`
}

function fmtDuration(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function randomState() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function ProviderLogo({ providerId }: { providerId: ProviderId }) {
  const common = 'w-7 h-7 rounded-md shrink-0 object-cover'
  const src = PROVIDER_ICON_SRC[providerId]
  if (src) {
    return <img className={common} src={src} alt="" aria-hidden="true" loading="lazy" decoding="async" />
  }
  const fallbackCommon = 'w-7 h-7 rounded-md shrink-0'
  if (providerId === 'strava') {
    return (
      <svg className={fallbackCommon} viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="6" fill="#FC4C02" />
        <polygon points="12,6 16,14 8,14" fill="#FFFFFF" />
        <polygon points="17,11 21,19 13,19" fill="#FFFFFF" />
      </svg>
    )
  }
  if (providerId === 'igpsport') {
    return (
      <svg className={fallbackCommon} viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="6" fill="#E8452E" />
        <circle cx="14" cy="14" r="7.2" fill="#FFFFFF" />
        <circle cx="14" cy="14" r="3.2" fill="#E8452E" />
      </svg>
    )
  }
  if (providerId === 'coros') {
    return (
      <svg className={fallbackCommon} viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="6" fill="#0F111A" />
        <path
          d="M14 7l4.9 2.8v5.4L14 18l-4.9-2.8V9.8L14 7zm0 2.4L11.2 11v3l2.8 1.6 2.8-1.6v-3L14 9.4z"
          fill="#E6002D"
        />
      </svg>
    )
  }
  if (providerId === 'garmin_cn' || providerId === 'garmin_global') {
    return (
      <svg className={fallbackCommon} viewBox="0 0 28 28" aria-hidden="true">
        <defs>
          <clipPath id={`garmin-clip-${providerId}`}>
            <rect x="0" y="0" width="28" height="28" rx="6" />
          </clipPath>
        </defs>
        <g clipPath={`url(#garmin-clip-${providerId})`}>
          <rect x="0" y="0" width="28" height="12" fill="#2EA8D8" />
          <rect x="0" y="12" width="28" height="16" fill="#4F535A" />
          <text
            x="2"
            y="8.8"
            fontSize="4.8"
            fontWeight="700"
            fontFamily="Arial, sans-serif"
            letterSpacing="0.2"
            fill="#1F2A33"
          >
            GARMIN
          </text>
          <path
            d="M21.8 18.3a7 7 0 1 0 0 4.4"
            fill="none"
            stroke="#14AEE8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M12.8 19.6h6.2"
            fill="none"
            stroke="#14AEE8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    )
  }
  return (
    <svg className={fallbackCommon} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="6" fill="#0F111A" />
      <path d="M7 18.5V9.5h10.2l2.3 3.2V18.5h-2.6V14H9.6v4.5H7zm2.6-7h6.2l-1-1.4H9.6v1.4z" fill="#00AEEF" />
      <polygon points="21.8,8.1 24.6,8.1 21.8,10.9" fill="#00AEEF" />
    </svg>
  )
}

export function ThirdPartyImportDialog({
  open,
  onClose,
  onSingleSuccess,
  onMultiSuccess,
}: ThirdPartyImportDialogProps) {
  const { user } = useAuth()
  const uploadMode = useStore((s) => s.uploadMode)
  const setAuthGateOpen = useStore((s) => s.setAuthGateOpen)
  const { handleFile, handleFiles } = useFileUpload({ onSuccess: onSingleSuccess, onMultiSuccess })

  const [step, setStep] = useState<Step>('source')
  const [selectedProvider, setSelectedProvider] = useState<ProviderId | null>(null)
  const [statusByProvider, setStatusByProvider] = useState<Record<ProviderId, ProviderStatus>>({
    strava: STRAVA_TEMP_UNAVAILABLE ? 'unavailable' : 'auth_required',
    garmin_cn: 'auth_required',
    garmin_global: 'auth_required',
    igpsport: 'auth_required',
    coros: 'auth_required',
  })
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [rememberCredential, setRememberCredential] = useState(false)
  const [acceptedNotice, setAcceptedNotice] = useState(false)
  const [activities, setActivities] = useState<ProviderActivitySummary[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const providerMeta = useMemo(
    () => PROVIDERS.find((p) => p.id === selectedProvider) ?? null,
    [selectedProvider],
  )
  const isGarminProvider = selectedProvider === 'garmin_cn' || selectedProvider === 'garmin_global'
  const showGarminLimitNotice = Boolean(
    isGarminProvider &&
      error &&
      (
        errorCode === 'rate_limited' ||
        errorCode === 'network_error' ||
        /(?:\b429\b|limit|rate|proxy|抓包)/i.test(error)
      ),
  )
  const autofillSectionToken = (selectedProvider ?? 'provider').replace(/[^a-z0-9]/gi, '')
  const activityIds = useMemo(() => activities.map((a) => a.id), [activities])
  const isAllSelected = useMemo(
    () =>
      uploadMode === 'multi' &&
      activityIds.length > 0 &&
      activityIds.every((id) => selectedIds.includes(id)),
    [activityIds, selectedIds, uploadMode],
  )

  useEffect(() => {
    if (!open) return
    setStep('source')
    setError(null)
    setErrorCode(null)
    setActivities([])
    setSelectedIds([])
    setNextCursor(null)
  }, [open])

  useEffect(() => {
    if (!selectedProvider) return
    const saved = loadSavedCredentials(selectedProvider)
    setUsername(saved.username)
    setPassword(saved.password)
    setRememberCredential(Boolean(saved.username || saved.password))
    setAcceptedNotice(false)
    setShowPassword(false)
    setError(null)
    setErrorCode(null)
  }, [selectedProvider])

  const handleProviderError = useCallback((provider: ProviderId, err: unknown) => {
    const known = err instanceof ProviderApiError ? err : new ProviderApiError('Unexpected provider error.')
    setError(known.message)
    setErrorCode(known.code)
    setStatusByProvider((s) => ({
      ...s,
      [provider]: known.code === 'rate_limited' ? 'rate_limited' : 'unavailable',
    }))
  }, [])

  const loadActivities = useCallback(async (provider: ProviderId, cursor?: string | null) => {
    setLoading(true)
    setError(null)
    setErrorCode(null)
    try {
      const data = await listProviderActivities(provider, cursor)
      setActivities((prev) => (cursor ? [...prev, ...data.items] : data.items))
      setNextCursor(data.nextCursor)
      if (!cursor) setSelectedIds([])
      setStep('activities')
      setStatusByProvider((s) => ({ ...s, [provider]: 'ready' }))
    } catch (err) {
      handleProviderError(provider, err)
    } finally {
      setLoading(false)
    }
  }, [handleProviderError])

  useEffect(() => {
    if (!open) return
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const state = params.get('state')
    if (!code || !state) return
    const savedState = window.localStorage.getItem(STRAVA_STATE_KEY)
    if (!savedState || savedState !== state) return

    setSelectedProvider('strava')
    setStep('auth')
    setLoading(true)
    setError(null)
    exchangeStravaCode(code)
      .then(async () => {
        setStatusByProvider((s) => ({ ...s, strava: 'ready' }))
        await loadActivities('strava')
      })
      .catch((err) => handleProviderError('strava', err))
      .finally(() => {
        setLoading(false)
        window.localStorage.removeItem(STRAVA_STATE_KEY)
        params.delete('code')
        params.delete('state')
        params.delete('scope')
        params.delete('error')
        params.delete('error_description')
        const next = params.toString()
        window.history.replaceState({}, '', `${window.location.pathname}${next ? `?${next}` : ''}`)
      })
  }, [handleProviderError, loadActivities, open])

  function startStravaOAuth() {
    try {
      const state = randomState()
      window.localStorage.setItem(STRAVA_STATE_KEY, state)
      window.location.href = createStravaAuthorizeUrl(state)
    } catch (err) {
      const known = err instanceof Error ? err : new Error('Failed to initiate Strava OAuth.')
      setError(known.message)
    }
  }

  async function submitPasswordAuth() {
    if (!selectedProvider) return
    if (!username.trim() || !password.trim()) {
      setError('Please input account and password.')
      return
    }
    if (!acceptedNotice) {
      setError('Please accept user notice first.')
      return
    }

    setLoading(true)
    setError(null)
    setErrorCode(null)
    try {
      await loginProvider(selectedProvider, { username: username.trim(), password })
      if (rememberCredential) {
        saveCredentials(selectedProvider, username.trim(), password)
      } else {
        clearCredentials(selectedProvider)
      }
      setStatusByProvider((s) => ({ ...s, [selectedProvider]: 'ready' }))
      await loadActivities(selectedProvider)
    } catch (err) {
      handleProviderError(selectedProvider, err)
    } finally {
      setLoading(false)
    }
  }

  async function submitStravaAuth() {
    if (!selectedProvider) return
    setLoading(true)
    setError(null)
    setErrorCode(null)
    try {
      await refreshStravaToken()
      setStatusByProvider((s) => ({ ...s, [selectedProvider]: 'ready' }))
      await loadActivities(selectedProvider)
    } catch {
      setLoading(false)
      startStravaOAuth()
    }
  }

  function toggleSelection(id: string) {
    if (uploadMode === 'single') {
      setSelectedIds([id])
      return
    }
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function selectAllActivities() {
    if (uploadMode !== 'multi') return
    setSelectedIds(activityIds)
  }

  function clearAllActivities() {
    if (uploadMode !== 'multi') return
    setSelectedIds([])
  }

  async function importSelected() {
    if (!selectedProvider) return
    if (selectedIds.length === 0) {
      setError('Please select at least one activity.')
      return
    }
    if (uploadMode === 'single' && selectedIds.length > 1) {
      setError('Single mode can only import one activity.')
      return
    }

    setLoading(true)
    setError(null)
    setErrorCode(null)
    const files: File[] = []
    const failed: Array<{ id: string; reason: string }> = []

    for (const id of selectedIds) {
      try {
        const file = await downloadProviderActivityFile(selectedProvider, id)
        files.push(file)
      } catch (err) {
        failed.push({
          id,
          reason: err instanceof Error ? err.message : 'download failed',
        })
      }
    }

    if (files.length === 0) {
      setLoading(false)
      setError(failed.length > 0 ? `All selected activities failed: ${failed[0].reason}` : 'Import failed.')
      return
    }

    if (uploadMode === 'single') await handleFile(files[0])
    else await handleFiles(files)

    setLoading(false)
    onClose()
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center px-4"
    >
      <div
        className="w-full max-w-[560px] rounded-2xl border border-white/10 bg-surface-container-low shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-headline text-xl font-bold text-on-surface">Import from Platforms</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface transition-colors"
            aria-label="Close"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="px-5 py-4 max-h-[75vh] overflow-y-auto">
          {step === 'source' && (
            <div className="space-y-2">
              {PROVIDERS.map((provider) => (
                <div key={provider.id} className="space-y-1">
                  <button
                    type="button"
                    disabled={STRAVA_TEMP_UNAVAILABLE && provider.id === 'strava'}
                    onClick={() => {
                      if (STRAVA_TEMP_UNAVAILABLE && provider.id === 'strava') return
                      if (!user) {
                        setError('Please sign in first.')
                        setErrorCode('not_authenticated')
                        setAuthGateOpen(true)
                        return
                      }
                      setSelectedProvider(provider.id)
                      setStep('auth')
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg bg-surface-container border transition-colors text-left ${
                      STRAVA_TEMP_UNAVAILABLE && provider.id === 'strava'
                        ? 'border-white/8 opacity-55 grayscale cursor-not-allowed'
                        : 'border-white/8 hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <ProviderLogo providerId={provider.id} />
                      <span className="font-headline text-on-surface">{provider.label}</span>
                      {STRAVA_TEMP_UNAVAILABLE && provider.id === 'strava' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-headline border border-white/20 text-on-surface-variant">
                          暂时不可用
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-on-surface-variant">
                      {STRAVA_TEMP_UNAVAILABLE && provider.id === 'strava'
                        ? '暂时不可用'
                        : STATUS_LABELS[statusByProvider[provider.id]]}
                    </span>
                  </button>
                  {STRAVA_TEMP_UNAVAILABLE && provider.id === 'strava' && (
                    <p className="pl-14 text-[11px] text-emerald-300 font-headline">{STRAVA_TEMP_HINT}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {step === 'auth' && providerMeta && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('source')}
                className="text-[12px] text-on-surface-variant hover:text-on-surface transition-colors"
              >
                ← Back to source list
              </button>
              <h3 className="font-headline text-lg font-bold text-on-surface">{providerMeta.label}</h3>

              {providerMeta.auth === 'oauth' ? (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={submitStravaAuth}
                    disabled={loading}
                    className="w-full px-4 py-3 rounded-lg bg-[#FC4C02] text-white font-headline font-bold hover:brightness-110 transition-all disabled:opacity-50"
                  >
                    {loading ? 'Checking token...' : 'Connect with Strava'}
                  </button>
                  <p className="text-xs text-on-surface-variant">
                    OAuth redirects to Strava and returns here automatically.
                  </p>
                </div>
              ) : (
                <div key={selectedProvider ?? 'provider-auth'} className="space-y-3">
                  <input
                    type="text"
                    id={`provider-username-${selectedProvider ?? 'unknown'}`}
                    name={`provider_username_${selectedProvider ?? 'unknown'}`}
                    autoComplete={`section-${autofillSectionToken} username`}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="请输入账号"
                    className="w-full px-3 py-3 rounded-lg bg-surface-container-highest border border-white/10 text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
                  />
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id={`provider-password-${selectedProvider ?? 'unknown'}`}
                      name={`provider_password_${selectedProvider ?? 'unknown'}`}
                      autoComplete={`section-${autofillSectionToken} current-password`}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="请输入密码"
                      className="w-full px-3 py-3 pr-10 rounded-lg bg-surface-container-highest border border-white/10 text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-on-surface-variant">
                    <input
                      type="checkbox"
                      checked={rememberCredential}
                      onChange={(e) => setRememberCredential(e.target.checked)}
                    />
                    记住账号密码（保存在当前浏览器）
                  </label>

                  <label className="flex items-start gap-2 text-xs text-on-surface-variant">
                    <input
                      type="checkbox"
                      checked={acceptedNotice}
                      onChange={(e) => setAcceptedNotice(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>{IMPORT_NOTICE}</span>
                  </label>

                  <button
                    type="button"
                    onClick={submitPasswordAuth}
                    disabled={loading}
                    className="w-full px-4 py-3 rounded-lg bg-primary text-on-primary font-headline font-bold hover:brightness-110 transition-all disabled:opacity-50"
                  >
                    {loading ? 'Logging in...' : '登录并拉取活动'}
                  </button>
                </div>
              )}
            </div>
          )}

          {step === 'activities' && providerMeta && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-headline text-lg font-bold text-on-surface">{providerMeta.label} 活动列表</h3>
                  <p className="text-xs text-on-surface-variant">
                    {uploadMode === 'single' ? 'Single mode: choose 1 activity' : 'Multi mode: choose multiple activities'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {uploadMode === 'multi' && (
                    <button
                      type="button"
                      onClick={isAllSelected ? clearAllActivities : selectAllActivities}
                      disabled={loading || activityIds.length === 0}
                      className="text-xs px-3 py-1.5 rounded-md border border-white/15 text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                    >
                      {isAllSelected ? '全不选' : '全选'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => loadActivities(providerMeta.id)}
                    disabled={loading}
                    className="text-xs px-3 py-1.5 rounded-md border border-white/15 text-on-surface-variant hover:text-on-surface"
                  >
                    Refresh
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto">
                {activities.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleSelection(a.id)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      selectedIds.includes(a.id)
                        ? 'border-primary bg-primary/10'
                        : 'border-white/10 bg-surface-container hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-headline text-sm font-bold text-on-surface truncate">{a.title}</p>
                        <p className="text-xs text-on-surface-variant">
                          {new Date(a.startTime).toLocaleDateString()} · {fmtDuration(a.durationS)}
                        </p>
                      </div>
                      <p className="text-sm font-headline text-primary">{fmtDistance(a.distanceM)}</p>
                    </div>
                  </button>
                ))}
              </div>

              {nextCursor && (
                <button
                  type="button"
                  onClick={() => loadActivities(providerMeta.id, nextCursor)}
                  disabled={loading}
                  className="w-full px-4 py-2.5 rounded-lg border border-white/10 text-on-surface-variant hover:text-on-surface"
                >
                  {loading ? 'Loading…' : 'Load more'}
                </button>
              )}

              <button
                type="button"
                onClick={importSelected}
                disabled={loading || selectedIds.length === 0}
                className="w-full px-4 py-3 rounded-lg bg-primary text-on-primary font-headline font-bold hover:brightness-110 transition-all disabled:opacity-50"
              >
                {loading ? 'Importing...' : `Import ${selectedIds.length} activity(s)`}
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 rounded-md bg-error-container/20 border border-error/30 text-error text-sm font-headline space-y-2">
              <p>{error}</p>
              {errorCode === 'not_authenticated' && (
                <button
                  type="button"
                  onClick={() => setAuthGateOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-error/40 text-error hover:bg-error/10"
                >
                  <span className="material-symbols-outlined text-[16px]">login</span>
                  Sign in
                </button>
              )}
            </div>
          )}

          {showGarminLimitNotice && (
            <div className="mt-4 p-3 rounded-md border border-amber-400/45 bg-amber-500/10 text-amber-200 text-sm space-y-2">
              <p className="font-headline">
                Garmin 代理登录当前可能触发平台限流（Limit）。建议临时改用本地文件上传。
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-md border border-amber-300/45 hover:bg-amber-300/10"
                >
                  改用本地上传
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
