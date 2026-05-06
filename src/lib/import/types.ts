export type ProviderId =
  | 'strava'
  | 'garmin_cn'
  | 'garmin_global'
  | 'igpsport'
  | 'coros'

export type ProviderStatus = 'ready' | 'auth_required' | 'unavailable' | 'rate_limited'

export interface ProviderActivitySummary {
  id: string
  title: string
  startTime: string
  distanceM: number
  durationS: number
  type: string
}

export interface ProviderImportResult {
  files: File[]
  failed: Array<{ id: string; reason: string }>
}

export interface ProviderListResponse {
  items: ProviderActivitySummary[]
  nextCursor: string | null
}
