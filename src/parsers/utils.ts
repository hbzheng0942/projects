import type { TrackPoint, ActivitySummary } from '../types/activity'

/**
 * Elevation gain/loss for GPX/TCX files.
 *
 * Garmin Connect exports DEM-corrected altitude in GPX/TCX files. Rather than
 * smoothing by point count (which varies by recording rate), we resample the
 * altitude stream at fixed 25-second intervals, then accumulate only changes
 * ≥ 5 m. This closely matches Garmin Connect's displayed ascent across
 * different ride lengths and recording frequencies (tested: ±1% on 25 km and
 * 221 km cycling files vs. Garmin Connect ground-truth).
 *
 * FIT barometric altitude uses a different function (smoothedElevation in fit.ts).
 */
export function timeInterpolatedElevation(
  points: TrackPoint[],
  stepSec = 25,
  threshold = 5,
): { gain: number; loss: number } {
  const timed = points.filter(
    (p): p is TrackPoint & { time: string; elevation: number } =>
      p.time != null && p.elevation != null,
  )
  if (timed.length < 2) return { gain: 0, loss: 0 }

  const ms = timed.map((p) => new Date(p.time).getTime())
  const eles = timed.map((p) => p.elevation)

  // Resample at fixed time steps
  const stepMs = stepSec * 1000
  const interp: number[] = [eles[0]]
  let target = ms[0] + stepMs
  let i = 1
  while (i < timed.length) {
    if (target <= ms[i]) {
      const t = (target - ms[i - 1]) / (ms[i] - ms[i - 1])
      interp.push(eles[i - 1] + (eles[i] - eles[i - 1]) * t)
      target += stepMs
    } else {
      i++
    }
  }

  // Accumulate with threshold
  let gain = 0, loss = 0, base = interp[0]
  for (const e of interp) {
    const diff = e - base
    if (Math.abs(diff) >= threshold) {
      if (diff > 0) gain += diff; else loss += Math.abs(diff)
      base = e
    }
  }
  return { gain: Math.round(gain), loss: Math.round(loss) }
}

/**
 * Elevation gain/loss for FIT barometric altitude via moving-average smoothing.
 * Exported so fit.ts can call it with FIT-specific params (W=10, threshold=2).
 */
export function smoothedElevation(
  altitudes: number[],
  W: number,
  threshold: number,
): { gain: number; loss: number } {
  if (altitudes.length === 0) return { gain: 0, loss: 0 }
  const sm = altitudes.map((_, i) => {
    const slice = altitudes.slice(Math.max(0, i - W), i + W + 1)
    return slice.reduce((a, b) => a + b, 0) / slice.length
  })
  let gain = 0, loss = 0, base = sm[0]
  for (const e of sm) {
    const diff = e - base
    if (Math.abs(diff) >= threshold) {
      if (diff > 0) gain += diff; else loss += Math.abs(diff)
      base = e
    }
  }
  return { gain: Math.round(gain), loss: Math.round(loss) }
}

export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function extractTrackPoints(
  coords: [number, number, number | undefined][],
  times?: (string | undefined)[]
): TrackPoint[] {
  return coords.map((c, i) => ({
    lng: c[0],
    lat: c[1],
    elevation: c[2],
    time: times?.[i],
  }))
}

export type SummaryComputationProfile = 'ride' | 'run' | 'hike' | 'walk' | 'other'

function profileThresholds(profile: SummaryComputationProfile): {
  movingGapSec: number
  distanceGapSec: number
} {
  switch (profile) {
    // Ride GPX/TCX often rely on dense recording + auto-pause gaps.
    case 'ride':
      return { movingGapSec: 10, distanceGapSec: 10 }
    // Running exports are usually sparser than cycling.
    case 'run':
      return { movingGapSec: 20, distanceGapSec: 45 }
    // Hike/walk/other: only drop clear pause gaps; preserve sparse moving samples.
    case 'hike':
    case 'walk':
    case 'other':
    default:
      return { movingGapSec: 50, distanceGapSec: 180 }
  }
}

export function computeSummary(
  points: TrackPoint[],
  profile: SummaryComputationProfile = 'ride',
): ActivitySummary {
  const { movingGapSec, distanceGapSec } = profileThresholds(profile)
  let distance = 0
  let movingTime = 0
  let maxSpeed = 0

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const d = haversineDistance(prev.lat, prev.lng, curr.lat, curr.lng)

    // Untimed tracks: keep geometric distance only.
    if (!prev.time || !curr.time) {
      distance += d
      continue
    }

    const dt = (new Date(curr.time).getTime() - new Date(prev.time).getTime()) / 1000
    if (dt <= 0) continue

    if (dt <= distanceGapSec) {
      distance += d
    }

    if (dt <= movingGapSec) {
      movingTime += dt
      const speed = (d / 1000) / (dt / 3600) // km/h
      if (speed < 200) maxSpeed = Math.max(maxSpeed, speed)
    }
  }

  const startTime = points[0]?.time
  const endTime = points[points.length - 1]?.time
  let duration = 0
  if (startTime && endTime) {
    duration = (new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000
  }

  const distKm = distance / 1000
  const avgSpeed = movingTime > 0 ? distKm / (movingTime / 3600) : 0

  // Use time-interpolated elevation: resamples at 25 s intervals then thresholds at 5 m.
  // Matches Garmin Connect's DEM-corrected ascent within ±1% on test rides.
  const { gain: elevationGain, loss: elevationLoss } = timeInterpolatedElevation(points)

  return {
    distance,
    duration,
    movingTime,
    avgSpeed,
    maxSpeed,
    elevationGain,
    elevationLoss,
    startTime,
    endTime,
  }
}

export function buildGeojsonFeature(
  coords: [number, number, number | undefined][]
): GeoJSON.Feature<GeoJSON.LineString> {
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: coords.map((c) => [c[0], c[1], ...(c[2] != null ? [c[2]] : [])]),
    },
  }
}

export function computeBounds(coords: [number, number, number | undefined][]) {
  let north = -90, south = 90, east = -180, west = 180
  for (const [lng, lat] of coords) {
    if (lat > north) north = lat
    if (lat < south) south = lat
    if (lng > east) east = lng
    if (lng < west) west = lng
  }
  return { north, south, east, west }
}
