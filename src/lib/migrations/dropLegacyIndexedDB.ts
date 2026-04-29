const FLAG_KEY = 'trailsnap.idb_dropped'

/**
 * One-shot cleanup of the IndexedDB database created by the now-removed
 * Phase 1 local-history feature. Idempotent — runs at most once per browser
 * thanks to the localStorage flag.
 */
export function dropLegacyIndexedDB(): void {
  if (typeof window === 'undefined') return
  try {
    if (window.localStorage.getItem(FLAG_KEY) === '1') return
    if (typeof indexedDB === 'undefined') return
    indexedDB.deleteDatabase('trailsnap')
    window.localStorage.setItem(FLAG_KEY, '1')
  } catch {
    // Storage may be unavailable (private mode, disabled cookies). Swallow —
    // worst case the cleanup retries next visit.
  }
}
