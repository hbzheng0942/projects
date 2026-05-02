import type { TrackPoint } from '../types/activity'

export type GradientEncoding = 'none' | 'speed' | 'elevation' | 'heartRate'

/** Linear interpolation between two hex colors at t ∈ [0, 1] */
function lerpHex(a: string, b: string, t: number): string {
  const ah = parseInt(a.slice(1), 16)
  const bh = parseInt(b.slice(1), 16)
  const ar = (ah >> 16) & 0xff; const ag = (ah >> 8) & 0xff; const ab = ah & 0xff
  const br = (bh >> 16) & 0xff; const bg = (bh >> 8) & 0xff; const bb = bh & 0xff
  const r = Math.round(ar + t * (br - ar))
  const g = Math.round(ag + t * (bg - ag))
  const b2 = Math.round(ab + t * (bb - ab))
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b2.toString(16).padStart(2, '0')}`
}

type ColorStop = [number, string]

/**
 * Maps a normalized value t ∈ [0, 1] through a list of color stops.
 * Stops: green (slow/low) → yellow → orange → red (fast/high)
 */
function mapToColor(t: number, stops: ColorStop[]): string {
  const clamped = Math.max(0, Math.min(1, t))
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i]
    const [t1, c1] = stops[i + 1]
    if (clamped <= t1) {
      const local = t1 === t0 ? 0 : (clamped - t0) / (t1 - t0)
      return lerpHex(c0, c1, local)
    }
  }
  return stops[stops.length - 1][1]
}

/** Speed ramp: green (slow) → yellow → orange → red (fast) */
const SPEED_STOPS: ColorStop[] = [
  [0.00, '#00D67C'],
  [0.35, '#9DC719'],
  [0.60, '#F5C518'],
  [0.80, '#FF7500'],
  [1.00, '#FF2A2A'],
]

/** Elevation ramp: blue (low) → cyan → green → yellow → brown (high) */
const ELEVATION_STOPS: ColorStop[] = [
  [0.00, '#4FC3F7'],
  [0.30, '#26C6DA'],
  [0.55, '#66BB6A'],
  [0.75, '#FFA726'],
  [1.00, '#8D6E63'],
]

/** Heart rate ramp: cyan (rest) → green → yellow → red (max effort) */
const HR_STOPS: ColorStop[] = [
  [0.00, '#26C6DA'],
  [0.30, '#66BB6A'],
  [0.55, '#FFEE58'],
  [0.80, '#FF7043'],
  [1.00, '#EF5350'],
]

function getStops(encoding: Exclude<GradientEncoding, 'none'>): ColorStop[] {
  if (encoding === 'elevation') return ELEVATION_STOPS
  if (encoding === 'heartRate') return HR_STOPS
  return SPEED_STOPS
}

/**
 * Build a GeoJSON FeatureCollection where each feature is a 2-point LineString
 * segment coloured by the given encoding. Each segment carries a `color` property
 * that Mapbox can read with ['get', 'color'].
 */
export function computeGradientSegments(
  trackPoints: TrackPoint[],
  encoding: Exclude<GradientEncoding, 'none'>,
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  if (trackPoints.length < 2) {
    return { type: 'FeatureCollection', features: [] }
  }

  // Extract per-point values
  function rawValue(p: TrackPoint): number | null {
    if (encoding === 'speed') return p.speed ?? null
    if (encoding === 'elevation') return p.elevation ?? null
    if (encoding === 'heartRate') return p.heartRate ?? null
    return null
  }

  // Compute per-segment values (midpoint average of the two endpoints)
  const segValues: number[] = []
  for (let i = 0; i < trackPoints.length - 1; i++) {
    const v0 = rawValue(trackPoints[i])
    const v1 = rawValue(trackPoints[i + 1])
    if (v0 !== null && v1 !== null) segValues.push((v0 + v1) / 2)
    else if (v0 !== null) segValues.push(v0)
    else if (v1 !== null) segValues.push(v1)
    else segValues.push(0)
  }

  const min = Math.min(...segValues)
  const max = Math.max(...segValues)
  const range = max - min || 1
  const stops = getStops(encoding)

  const features: GeoJSON.Feature<GeoJSON.LineString>[] = []
  for (let i = 0; i < trackPoints.length - 1; i++) {
    const t = (segValues[i] - min) / range
    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [trackPoints[i].lng, trackPoints[i].lat],
          [trackPoints[i + 1].lng, trackPoints[i + 1].lat],
        ],
      },
      properties: { color: mapToColor(t, stops) },
    })
  }

  return { type: 'FeatureCollection', features }
}
