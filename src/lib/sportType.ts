import type { SportType } from '../types/canvas'
import type { MultiActivityType } from '../types/activitySet'

/** Map a sport hint (from file) + fallback (from sport selector) → MultiActivityType. */
export function inferMultiActivityType(
  sportHint: string | undefined,
  fallback: SportType,
): MultiActivityType {
  const h = (sportHint ?? '').toLowerCase()
  if (!h) return sportFallback(fallback)

  if (h.includes('cycl') || h.includes('bik') || h === 'ride') return 'ride'
  if (h.includes('run')) return 'run'
  if (h.includes('hik')) return 'hike'
  if (h.includes('walk')) return 'walk'
  return sportFallback(fallback)
}

function sportFallback(s: SportType): MultiActivityType {
  switch (s) {
    case 'cycling':
      return 'ride'
    case 'running':
      return 'run'
    case 'hiking':
      return 'hike'
    default:
      return 'other'
  }
}
