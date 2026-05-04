import { gpx } from '@tmcw/togeojson'
import type { ActivityData } from '../types/activity'
import { computeSummary, extractTrackPoints, buildGeojsonFeature, computeBounds } from './utils'
import { resolveSportProfile } from '../lib/sportType'
import type { ParseOptions } from './options'

export function parseGPX(text: string, fileName: string, options: ParseOptions = {}): ActivityData {
  const dom = new DOMParser().parseFromString(text, 'text/xml')
  const parsed = gpx(dom)

  const coords: [number, number, number | undefined][] = []
  const times: (string | undefined)[] = []

  for (const feature of parsed.features) {
    if (feature.geometry.type === 'LineString') {
      for (const coord of feature.geometry.coordinates) {
        coords.push([coord[0], coord[1], coord[2]])
      }
      const props = feature.properties as Record<string, unknown>
      if (props?.coordinateProperties && typeof props.coordinateProperties === 'object') {
        const cp = props.coordinateProperties as Record<string, unknown>
        if (Array.isArray(cp.times)) {
          times.push(...(cp.times as string[]))
        }
      }
    } else if (feature.geometry.type === 'MultiLineString') {
      for (const line of feature.geometry.coordinates) {
        for (const coord of line) {
          coords.push([coord[0], coord[1], coord[2]])
        }
      }
    }
  }

  if (coords.length === 0) {
    throw new Error('No track data found in GPX file')
  }

  // Sport hint from <type> element of first <trk> (most common Garmin export)
  const typeEl = dom.querySelector('trk > type') ?? dom.querySelector('type')
  const sportHint = typeEl?.textContent?.trim() || undefined

  const trackPoints = extractTrackPoints(coords, times)
  const profile = resolveSportProfile(sportHint, options.fallbackSportType)
  const summary = computeSummary(trackPoints, profile)
  const geojson = buildGeojsonFeature(coords)
  const bounds = computeBounds(coords)

  return { fileName, trackPoints, summary, bounds, geojson, sportHint }
}
