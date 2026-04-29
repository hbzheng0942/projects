import { kml } from '@tmcw/togeojson'
import type { ActivityData } from '../types/activity'
import { computeSummary, extractTrackPoints, buildGeojsonFeature, computeBounds } from './utils'

export function parseKML(text: string, fileName: string): ActivityData {
  const dom = new DOMParser().parseFromString(text, 'text/xml')
  const parsed = kml(dom)

  const coords: [number, number, number | undefined][] = []
  const times: (string | undefined)[] = []
  
  for (const feature of parsed.features) {
    const geom = feature.geometry
    if (!geom) continue

    if (geom.type === 'LineString') {
      const coordinates = (geom as any).coordinates as number[][]
      for (const coord of coordinates) {
        coords.push([coord[0], coord[1], coord[2] != null ? coord[2] : undefined])
      }
      const props = feature.properties as Record<string, any>
      if (props?.coordinateProperties && typeof props.coordinateProperties === 'object') {
        const cp = props.coordinateProperties as Record<string, any>
        if (Array.isArray(cp.times)) {
          times.push(...(cp.times as string[]))
        }
      }
    } else if (geom.type === 'MultiLineString') {
      const lines = (geom as any).coordinates as number[][][]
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

  const trackPoints = extractTrackPoints(coords, times)
  const summary = computeSummary(trackPoints)
  const geojson = buildGeojsonFeature(coords)
  const bounds = computeBounds(coords)

  return { fileName, trackPoints, summary, bounds, geojson }
}
