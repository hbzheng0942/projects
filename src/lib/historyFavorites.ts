const STORAGE_PREFIX = 'trailsnap:history:favorites:'

function keyFor(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`
}

export function loadFavoriteCardIds(userId: string): string[] {
  try {
    const raw = localStorage.getItem(keyFor(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((v): v is string => typeof v === 'string')
  } catch {
    return []
  }
}

export function saveFavoriteCardIds(userId: string, ids: string[]): void {
  localStorage.setItem(keyFor(userId), JSON.stringify(ids))
}

