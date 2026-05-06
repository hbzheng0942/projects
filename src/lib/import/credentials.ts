import type { ProviderId } from './types'

interface SavedCredentials {
  username: string
  password: string
}

type SavedCredentialsMap = Partial<Record<ProviderId, SavedCredentials>>

const STORE_KEY = 'trailsnap.provider.credentials.v1'

function key(provider: ProviderId, field: 'username' | 'password') {
  return `trailsnap.provider.${provider}.${field}`
}

function readMap(): SavedCredentialsMap {
  if (typeof window === 'undefined') return {}
  const raw = window.localStorage.getItem(STORE_KEY)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as SavedCredentialsMap
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeMap(map: SavedCredentialsMap) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORE_KEY, JSON.stringify(map))
}

export function loadSavedCredentials(provider: ProviderId): SavedCredentials {
  if (typeof window === 'undefined') return { username: '', password: '' }
  const map = readMap()
  const scoped = map[provider]
  if (scoped && (scoped.username || scoped.password)) {
    return { username: scoped.username ?? '', password: scoped.password ?? '' }
  }
  return {
    username: window.localStorage.getItem(key(provider, 'username')) ?? '',
    password: window.localStorage.getItem(key(provider, 'password')) ?? '',
  }
}

export function saveCredentials(provider: ProviderId, username: string, password: string) {
  if (typeof window === 'undefined') return
  const map = readMap()
  map[provider] = { username, password }
  writeMap(map)
  window.localStorage.setItem(key(provider, 'username'), username)
  window.localStorage.setItem(key(provider, 'password'), password)
}

export function clearCredentials(provider: ProviderId) {
  if (typeof window === 'undefined') return
  const map = readMap()
  delete map[provider]
  writeMap(map)
  window.localStorage.removeItem(key(provider, 'username'))
  window.localStorage.removeItem(key(provider, 'password'))
}
