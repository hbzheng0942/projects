import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const projectRef = (() => {
  if (!url) return null
  try {
    return new URL(url).hostname.split('.')[0] ?? null
  } catch {
    return null
  }
})()
export const SUPABASE_AUTH_STORAGE_KEY = projectRef ? `sb-${projectRef}-auth-token` : null

if (!url || !anonKey) {
  console.warn('[trailsnap] Supabase env vars missing — auth disabled.')
}

export const supabase = createClient(url ?? 'http://localhost', anonKey ?? 'anon', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export const supabaseConfigured = !!(url && anonKey)
