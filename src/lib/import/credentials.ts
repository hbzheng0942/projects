import type { ProviderId } from './types'

interface SavedCredentials {
  username: string
  password: string
}

function key(provider: ProviderId, field: 'username' | 'password') {
  return `trailsnap.provider.${provider}.${field}`
}

export function loadSavedCredentials(provider: ProviderId): SavedCredentials {
  if (typeof window === 'undefined') return { username: '', password: '' }
  return {
    username: window.localStorage.getItem(key(provider, 'username')) ?? '',
    password: window.localStorage.getItem(key(provider, 'password')) ?? '',
  }
}

export function saveCredentials(provider: ProviderId, username: string, password: string) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(key(provider, 'username'), username)
  window.localStorage.setItem(key(provider, 'password'), password)
}

export function clearCredentials(provider: ProviderId) {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(key(provider, 'username'))
  window.localStorage.removeItem(key(provider, 'password'))
}

