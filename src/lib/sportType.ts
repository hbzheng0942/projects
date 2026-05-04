import type { SportType } from '../types/canvas'
import type { MultiActivityType } from '../types/activitySet'

export type SportProfile = 'ride' | 'run' | 'hike' | 'walk' | 'other'

/** Map a sport hint (from file) + fallback (from sport selector) → MultiActivityType. */
export function inferMultiActivityType(
  sportHint: string | undefined,
  fallback?: SportType,
): MultiActivityType {
  const mapped = mapHintToProfile(sportHint)
  if (mapped) return profileToActivityType(mapped)
  return sportFallback(fallback)
}

/** Parser profile priority: file hint > manual fallback > other. */
export function resolveSportProfile(
  sportHint: string | undefined,
  fallback?: SportType,
): SportProfile {
  const mapped = mapHintToProfile(sportHint)
  if (mapped) return mapped
  if (fallback) return sportFallback(fallback)
  return 'other'
}

export function profileToActivityType(p: SportProfile): MultiActivityType {
  switch (p) {
    case 'ride':
      return 'ride'
    case 'run':
      return 'run'
    case 'hike':
      return 'hike'
    case 'walk':
      return 'walk'
    default:
      return 'other'
  }
}

function sportFallback(s?: SportType): SportProfile {
  switch (s) {
    case 'cycling':
      return 'ride'
    case 'running':
      return 'run'
    case 'hiking':
      return 'hike'
    case 'other':
      return 'other'
    default:
      return 'other'
  }
}

function mapHintToProfile(hint: string | undefined): SportProfile | undefined {
  const h = (hint ?? '').trim().toLowerCase()
  if (!h) return undefined

  // 2bulu sport-type ids (seen in exports): 3=mountaineering, 18=hiking.
  if (h === '3' || h === '18') return 'hike'

  if (
    h.includes('cycl') ||
    h.includes('bik') ||
    h.includes('ride') ||
    h.includes('骑行') ||
    h.includes('自行车') ||
    h.includes('单车')
  ) return 'ride'

  if (
    h.includes('run') ||
    h.includes('jog') ||
    h.includes('trailrun') ||
    h.includes('跑')
  ) return 'run'

  if (
    h.includes('walk') ||
    h.includes('步行') ||
    h.includes('走路') ||
    h.includes('散步')
  ) return 'walk'

  if (
    h.includes('hik') ||
    h.includes('trek') ||
    h.includes('mountain') ||
    h.includes('徒步') ||
    h.includes('爬山') ||
    h.includes('登山')
  ) return 'hike'

  return undefined
}
