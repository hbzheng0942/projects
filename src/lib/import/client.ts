import { supabase } from '../supabase'
import type { ProviderId, ProviderListResponse } from './types'

const API_BASE = (import.meta.env.VITE_PROVIDER_API_BASE_URL as string | undefined)?.replace(/\/$/, '')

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
  if (!API_BASE) {
    throw new ProviderApiError('Provider API base URL missing. Set VITE_PROVIDER_API_BASE_URL.', 'missing_config')
  }
  const token = await getAuthToken()
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json')

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch {
    throw new ProviderApiError('Provider API unreachable.', 'network_error', true)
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

function parseFileName(contentDisposition: string | null, fallback: string): string {
  if (!contentDisposition) return fallback
  const quoted = /filename="([^"]+)"/i.exec(contentDisposition)?.[1]
  const plain = /filename=([^;]+)/i.exec(contentDisposition)?.[1]?.trim()
  return (quoted || plain || fallback).replace(/^["']|["']$/g, '')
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
  await apiFetch(`/providers/${provider}/auth/login`, {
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
  const res = await apiFetch(`/providers/${provider}/activities${query.size ? `?${query.toString()}` : ''}`)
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
  const res = await apiFetch(`/providers/${provider}/activities/${encodeURIComponent(activityId)}/file`)
  const blob = await res.blob()
  const filename = parseFileName(res.headers.get('content-disposition'), `${provider}-${activityId}.gpx`)
  return new File([blob], filename, { type: blob.type || 'application/octet-stream' })
}

