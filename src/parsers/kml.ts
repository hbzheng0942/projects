import { kml } from '@tmcw/togeojson'
import type { ActivityData } from '../types/activity'
import { computeSummary, extractTrackPoints, buildGeojsonFeature, computeBounds } from './utils'
import { resolveSportProfile } from '../lib/sportType'
import type { ParseOptions } from './options'

export function parseKML(text: string, fileName: string, options: ParseOptions = {}): ActivityData {
  const dom = new DOMParser().parseFromString(text, 'text/xml')
  const parsed = kml(dom)

  const coords: [number, number, number | undefined][] = []
  const times: (string | undefined)[] = []
  
  for (const feature of parsed.features) {
    const geom = feature.geometry
    if (!geom) continue

    if (geom.type === 'LineString') {
      const coordinates = (geom as GeoJSON.LineString).coordinates as number[][]
      for (const coord of coordinates) {
        coords.push([coord[0], coord[1], coord[2] != null ? coord[2] : undefined])
      }
      const props = feature.properties as Record<string, unknown>
      if (props?.coordinateProperties && typeof props.coordinateProperties === 'object') {
        const cp = props.coordinateProperties as Record<string, unknown>
        if (Array.isArray(cp.times)) {
          times.push(...(cp.times as string[]))
        }
      }
    } else if (geom.type === 'MultiLineString') {
      const lines = (geom as GeoJSON.MultiLineString).coordinates as number[][][]
      for (const line of lines) {
        for (const coord of line) {
          coords.push([coord[0], coord[1], coord[2] != null ? coord[2] : undefined])
        }
      }
    }
  }

  if (coords.length === 0) {
    throw new Error('No track data found in KML file')
  }

  const trackTags = getKmlDataValue(dom, 'TrackTags')
  const sportTypeId = getKmlDataValue(dom, 'SportTypeId')
  const sportHint = trackTags || sportTypeId || undefined

  const trackPoints = extractTrackPoints(coords, times)
  const profile = resolveSportProfile(sportHint, options.fallbackSportType)
  let summary = computeSummary(trackPoints, profile)
  summary = applyKmlExtendedSummary(summary, dom)
  const geojson = buildGeojsonFeature(coords)
  const bounds = computeBounds(coords)

  return { fileName, trackPoints, summary, bounds, geojson, sportHint }
}

function getKmlDataValue(dom: Document, name: string): string | undefined {
  const dataEls = dom.querySelectorAll('Data')
  for (const el of dataEls) {
    if (el.getAttribute('name') !== name) continue
    const valueEl = el.querySelector('value')
    const raw = valueEl?.textContent?.trim()
    if (!raw) return undefined
    return raw
      .replace('<![CDATA[', '')
      .replace(']]>', '')
      .trim()
  }
  return undefined
}

function applyKmlExtendedSummary(
  base: ReturnType<typeof computeSummary>,
  dom: Document,
): ReturnType<typeof computeSummary> {
  const beginMs = Number(getKmlDataValue(dom, 'BeginTime'))
  const endMs = Number(getKmlDataValue(dom, 'EndTime'))
  const mileageMeters = Number(getKmlDataValue(dom, 'Mileage'))
  const pauseRaw = Number(getKmlDataValue(dom, 'PauseTime'))
  const calories = Number(getKmlDataValue(dom, 'Calorie'))

  const hasBeginEnd = Number.isFinite(beginMs) && Number.isFinite(endMs) && endMs > beginMs
  const duration = hasBeginEnd ? (endMs - beginMs) / 1000 : base.duration
  const isTwoBuluLike = hasBeginEnd && !!getKmlDataValue(dom, 'TrackId') && !!getKmlDataValue(dom, 'SportTypeId')
  const pause = normalizePauseSeconds(pauseRaw, duration, isTwoBuluLike)
  const movingTime = pause != null ? Math.max(duration - pause, 0) : base.movingTime
  const distance = Number.isFinite(mileageMeters) && mileageMeters > 0 ? mileageMeters : base.distance
  const avgSpeed = movingTime > 0 ? (distance / 1000) / (movingTime / 3600) : 0

  return {
    ...base,
    distance,
    duration,
    movingTime,
    avgSpeed,
    ...(Number.isFinite(calories) ? { calories: Math.round(calories) } : {}),
    ...(hasBeginEnd
      ? { startTime: new Date(beginMs).toISOString(), endTime: new Date(endMs).toISOString() }
      : {}),
  }
}

function normalizePauseSeconds(
  raw: number,
  duration: number,
  assumeMilliseconds = false,
): number | undefined {
  if (!Number.isFinite(raw) || raw < 0 || duration <= 0) return undefined
  // 2bulu KML uses milliseconds for PauseTime.
  let pause = assumeMilliseconds ? raw / 1000 : raw
  if (!assumeMilliseconds && pause > duration * 4) pause = raw / 1000
  if (pause < 0 || pause > duration * 1.2) return undefined
  return pause
}
