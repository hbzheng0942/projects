import { supabase } from '../supabase'
import type { ProviderId, ProviderListResponse } from './types'

const API_BASE = (import.meta.env.VITE_PROVIDER_API_BASE_URL as string | undefined)?.replace(/\/$/, '')
const GARMIN_LOCAL_API_BASE = (import.meta.env.VITE_GARMIN_LOCAL_API_BASE_URL as string | undefined)?.replace(/\/$/, '')
const GARMIN_LOCAL_FIRST = String(import.meta.env.VITE_GARMIN_LOCAL_FIRST || '').toLowerCase() === 'true'
const GARMIN_LOCAL_STRICT = String(import.meta.env.VITE_GARMIN_LOCAL_STRICT || '').toLowerCase() === 'true'

interface ApiErrorPayload {
  code?: string
  message?: string
  retryable?: boolean
}

export class ProviderApiError extends Error {
  code: string
  retryable: boolean

  constructor(message: string, code = 'provider_error', retryable = false) {
    super(message)
    this.code = code
    this.retryable = retryable
  }
}

async function getAuthToken(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new ProviderApiError('Please sign in first.', 'not_authenticated')
  return token
}

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  if (!API_BASE) throw new ProviderApiError('Provider API base URL missing. Set VITE_PROVIDER_API_BASE_URL.', 'missing_config')
  return apiFetchWithBase(API_BASE, path, init)
}

async function apiFetchWithBase(baseUrl: string, path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAuthToken()
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json')

  let res: Response
  try {
    res = await fetch(`${baseUrl}${path}`, { ...init, headers })
  } catch {
    throw new ProviderApiError(`Provider API unreachable (${baseUrl}).`, 'network_error', true)
  }

  if (!res.ok) {
    let payload: ApiErrorPayload | null = null
    try {
      payload = (await res.json()) as ApiErrorPayload
    } catch {
      payload = null
    }
    throw new ProviderApiError(
      payload?.message || `Request failed (${res.status})`,
      payload?.code || `http_${res.status}`,
      Boolean(payload?.retryable),
    )
  }

  return res
}

function isGarminProvider(provider: ProviderId): boolean {
  return provider === 'garmin_cn' || provider === 'garmin_global'
}

async function apiFetchForProvider(provider: ProviderId, path: string, init: RequestInit = {}): Promise<Response> {
  const useLocal = isGarminProvider(provider) && Boolean(GARMIN_LOCAL_API_BASE)
  if (!useLocal) return apiFetch(path, init)

  if (GARMIN_LOCAL_STRICT) {
    const localBase = GARMIN_LOCAL_API_BASE
    if (!localBase) {
      throw new ProviderApiError('Garmin local bridge URL missing. Set VITE_GARMIN_LOCAL_API_BASE_URL.', 'missing_config')
    }
    try {
      return await apiFetchWithBase(localBase, path, init)
    } catch (err) {
      const known = err instanceof ProviderApiError ? err : new ProviderApiError('Unexpected provider error.')
      if (known.code === 'network_error') {
        throw new ProviderApiError(
          `Garmin local bridge unreachable (${localBase}). Strict local mode blocked cloud fallback.`,
          'local_bridge_unreachable',
          true,
        )
      }
      throw known
    }
  }

  const localFirst = GARMIN_LOCAL_FIRST
  const first = localFirst ? GARMIN_LOCAL_API_BASE : API_BASE
  const second = localFirst ? API_BASE : GARMIN_LOCAL_API_BASE
  if (!first) throw new ProviderApiError('Provider API base URL missing.', 'missing_config')

  try {
    return await apiFetchWithBase(first, path, init)
  } catch (err) {
    const known = err instanceof ProviderApiError ? err : new ProviderApiError('Unexpected provider error.')
    // Cloud 429 -> always try local bridge fallback once.
    // Local network failure -> try cloud fallback once.
    const shouldFallback =
      (first === API_BASE && known.code === 'rate_limited') ||
      (first === GARMIN_LOCAL_API_BASE && known.code === 'network_error')
    if (!shouldFallback) throw known
    if (!second) throw known
    return await apiFetchWithBase(second, path, init)
  }
}

function parseFileName(contentDisposition: string | null, fallback: string): string {
  if (!contentDisposition) return fallback
  const quoted = /filename="([^"]+)"/i.exec(contentDisposition)?.[1]
  const plain = /filename=([^;]+)/i.exec(contentDisposition)?.[1]?.trim()
  return (quoted || plain || fallback).replace(/^["']|["']$/g, '')
}

const SUPPORTED_EXTS = new Set(['gpx', 'fit', 'tcx', 'kml', 'xml'])

function getExt(name: string): string | null {
  const ext = name.split('.').pop()?.toLowerCase()
  if (!ext || !SUPPORTED_EXTS.has(ext)) return null
  return ext
}

function inferExtFromContentType(contentType: string): string | null {
  const ct = contentType.toLowerCase()
  if (ct.includes('gpx')) return 'gpx'
  if (ct.includes('tcx')) return 'tcx'
  if (ct.includes('kml')) return 'kml'
  if (ct.includes('fit')) return 'fit'
  if (ct.includes('xml')) return 'xml'
  return null
}

async function inferExtFromBlob(blob: Blob): Promise<string | null> {
  if (!blob.size) return null
  const head = await blob.slice(0, 4096).arrayBuffer()
  const bytes = new Uint8Array(head)

  if (bytes.length >= 12) {
    const fitMagic = new TextDecoder().decode(bytes.slice(8, 12))
    if (fitMagic === '.FIT') return 'fit'
  }

  const textHead = new TextDecoder().decode(bytes).trimStart().toLowerCase()
  if (textHead.startsWith('<?xml') || textHead.startsWith('<')) {
    if (textHead.includes('<gpx')) return 'gpx'
    if (textHead.includes('<trainingcenterdatabase')) return 'tcx'
    if (textHead.includes('<kml')) return 'kml'
    return 'xml'
  }
  return null
}

async function normalizeImportedFilename(
  blob: Blob,
  contentDisposition: string | null,
  fallbackBase: string,
): Promise<string> {
  const rawName = parseFileName(contentDisposition, fallbackBase)
  const existingExt = getExt(rawName)
  if (existingExt) return rawName

  const inferredExt =
    inferExtFromContentType(blob.type) ||
    (await inferExtFromBlob(blob)) ||
    'fit'

  const dotIndex = rawName.lastIndexOf('.')
  const stem = dotIndex > 0 ? rawName.slice(0, dotIndex) : rawName
  return `${stem}.${inferredExt}`
}

export function createStravaAuthorizeUrl(state: string): string {
  const clientId = import.meta.env.VITE_STRAVA_CLIENT_ID as string | undefined
  const redirectUri = import.meta.env.VITE_STRAVA_REDIRECT_URI as string | undefined
  if (!clientId || !redirectUri) {
    throw new ProviderApiError(
      'Missing Strava OAuth env vars. Set VITE_STRAVA_CLIENT_ID and VITE_STRAVA_REDIRECT_URI.',
      'missing_config',
    )
  }
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    approval_prompt: 'auto',
    scope: 'activity:read,activity:read_all',
    state,
  })
  return `https://www.strava.com/oauth/authorize?${params.toString()}`
}

export async function exchangeStravaCode(code: string): Promise<void> {
  await apiFetch('/providers/strava/oauth/exchange', {
    method: 'POST',
    body: JSON.stringify({ code }),
  })
}

export async function refreshStravaToken(): Promise<void> {
  await apiFetch('/providers/strava/oauth/refresh', { method: 'POST' })
}

export async function loginProvider(
  provider: ProviderId,
  payload: { username: string; password: string },
): Promise<void> {
  await apiFetchForProvider(provider, `/providers/${provider}/auth/login`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function listProviderActivities(
  provider: ProviderId,
  cursor?: string | null,
): Promise<ProviderListResponse> {
  const query = new URLSearchParams()
  if (cursor) query.set('cursor', cursor)
  const res = await apiFetchForProvider(provider, `/providers/${provider}/activities${query.size ? `?${query.toString()}` : ''}`)
  const data = (await res.json()) as ProviderListResponse
  return {
    items: data.items ?? [],
    nextCursor: data.nextCursor ?? null,
  }
}

export async function downloadProviderActivityFile(
  provider: ProviderId,
  activityId: string,
): Promise<File> {
  const res = await apiFetchForProvider(provider, `/providers/${provider}/activities/${encodeURIComponent(activityId)}/file`)
  const blob = await res.blob()
  const filename = await normalizeImportedFilename(blob, res.headers.get('content-disposition'), `${provider}-${activityId}`)
  return new File([blob], filename, { type: blob.type || 'application/octet-stream' })
}
