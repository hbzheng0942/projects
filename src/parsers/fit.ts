import FitParser from 'fit-file-parser'
import type { ActivityData, ActivitySummary, TrackPoint } from '../types/activity'
import { buildGeojsonFeature, computeBounds, smoothedElevation } from './utils'


interface FitRecord {
  position_lat?: number
  position_long?: number
  altitude?: number
  enhanced_altitude?: number
  timestamp?: Date | string
  heart_rate?: number
  speed?: number
  enhanced_speed?: number
  distance?: number // accumulated distance in meters (device odometer)
}

// Fields we use from the FIT session message
interface FitSession {
  start_time?: string
  total_elapsed_time?: number  // wall-clock time including any manual pauses (seconds)
  total_timer_time?: number    // timer-running time = what Garmin Connect shows as activity time (seconds)
  total_distance?: number      // device-computed distance (meters)
  total_ascent?: number        // device-computed elevation gain (meters)
  total_descent?: number       // device-computed elevation loss (meters)
  avg_speed?: number           // km/h (fit-file-parser converts with speedUnit:'km/h')
  max_speed?: number           // km/h (may be absent; use enhanced_max_speed)
  enhanced_max_speed?: number  // km/h (preferred on modern Garmin devices)
  avg_heart_rate?: number      // bpm
  max_heart_rate?: number      // bpm
  total_calories?: number      // kcal
  sport?: string               // 'cycling' | 'running' | 'hiking' | 'walking' | ...
  sub_sport?: string
}

type ParsedData = { records?: FitRecord[]; sessions?: FitSession[] }
type AsyncParser = { parseAsync(content: ArrayBuffer): Promise<ParsedData> }

export async function parseFIT(buffer: ArrayBuffer, fileName: string): Promise<ActivityData> {
  const parser = new FitParser({
    force: true,
    speedUnit: 'km/h',
    lengthUnit: 'm',
    mode: 'list',
  })

  // fit-file-parser's types are not fully resolved under moduleResolution:"bundler"
  let data: ParsedData
  try {
    data = await (parser as unknown as AsyncParser).parseAsync(buffer)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to parse FIT file: ${message}`)
  }

  const records = data.records ?? []
  const session = data.sessions?.[0]  // single-sport activities have exactly one session

  // ── Build track points from GPS records ──────────────────────────────────────
  const trackPoints: TrackPoint[] = []
  const coords: [number, number, number | undefined][] = []

  for (const rec of records) {
    if (rec.position_lat == null || rec.position_long == null) continue
    const elevation = rec.enhanced_altitude ?? rec.altitude
    const time =
      rec.timestamp instanceof Date
        ? rec.timestamp.toISOString()
        : typeof rec.timestamp === 'string'
          ? rec.timestamp
          : undefined
    trackPoints.push({
      lat: rec.position_lat,
      lng: rec.position_long,
      elevation,
      time,
      heartRate: rec.heart_rate,
      speed: rec.enhanced_speed ?? rec.speed,
    })
    coords.push([rec.position_long, rec.position_lat, elevation])
  }

  if (coords.length === 0) {
    throw new Error('No GPS data found in FIT file')
  }

  const summary = buildSummary(trackPoints, records, session)

  const geojson = buildGeojsonFeature(coords)
  const bounds = computeBounds(coords)

  return { fileName, trackPoints, summary, bounds, geojson, sportHint: session?.sport }
}

/**
 * Build ActivitySummary using the FIT session message as the authoritative
 * source where available, falling back to record-level computation only when
 * session fields are absent.
 *
 * Garmin terminology:
 *   total_elapsed_time  = wall-clock time (includes manual pauses / auto-pause off)
 *   total_timer_time    = time the activity timer was running (auto-pause excluded)
 *                         → this is what Garmin Connect displays as the activity time
 *   total_moving_time   = time with speed > 0 (not used here; equals timer time for
 *                         most auto-pause rides and adds confusion for manual-pause ones)
 */
function buildSummary(
  points: TrackPoint[],
  records: FitRecord[],
  session: FitSession | undefined,
): ActivitySummary {
  const startTime = points[0]?.time
  const endTime = points[points.length - 1]?.time

  // ── Times ───────────────────────────────────────────────────────────────────
  const computedElapsed =
    startTime && endTime
      ? (new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000
      : 0

  const duration = session?.total_elapsed_time ?? computedElapsed
  // total_timer_time is the canonical "how long was my ride" value on Garmin
  const movingTime = session?.total_timer_time ?? computedElapsed

  // ── Distance ─────────────────────────────────────────────────────────────────
  // Prefer session total, then last accumulated record distance, then Haversine
  const distance =
    session?.total_distance ??
    [...records].reverse().find((r) => r.distance != null)?.distance ??
    haversineTotal(points)

  // ── Elevation ────────────────────────────────────────────────────────────────
  // session.total_ascent reflects the device's on-chip barometric accumulation
  // (~3x too high vs Garmin Connect). Garmin Connect overrides this with DEM
  // (terrain map) elevation correction. We can't replicate DEM without an API,
  // but a 10-sample moving-average smooth + 2m threshold on the raw altitude
  // records closely approximates Garmin Connect's corrected output.
  const rawAltitudes = records
    .map((r) => r.enhanced_altitude ?? r.altitude)
    .filter((v): v is number => v != null)
  // FIT enhanced_altitude is raw barometric sensor data — needs heavier smoothing (W=10, 2 m threshold)
  // GPX/TCX use DEM-corrected altitude exported by Garmin Connect → lighter smoothing in utils.ts
  const { gain: elevationGain, loss: elevationLoss } = smoothedElevation(rawAltitudes, 10, 2)

  // ── Speed ────────────────────────────────────────────────────────────────────
  const distKm = distance / 1000
  const avgSpeed = movingTime > 0 ? distKm / (movingTime / 3600) : 0

  // Max speed from records (95th-percentile-ish: skip GPS spikes by capping at 3× avg speed
  // or 120 km/h, whichever is lower). Used as the sanity-checked ground truth.
  const speedCap = Math.min(Math.max(avgSpeed * 3, 50), 120)
  const recordMaxSpeed = records.reduce((m, r) => {
    const s = r.enhanced_speed ?? r.speed ?? 0
    return s > m && s <= speedCap ? s : m
  }, 0)

  // Prefer session max speed, but reject GPS-glitch spikes (> speedCap) and fall
  // back to the record-derived value. enhanced_max_speed is the preferred field
  // on modern Garmin devices; max_speed may be absent.
  const sessionMaxSpeed = session?.enhanced_max_speed ?? session?.max_speed
  const maxSpeed =
    sessionMaxSpeed != null && sessionMaxSpeed <= speedCap
      ? sessionMaxSpeed
      : recordMaxSpeed

  // ── Heart rate ───────────────────────────────────────────────────────────────
  const avgHeartRate = session?.avg_heart_rate
    ? Math.round(session.avg_heart_rate)
    : computeAvgHR(points)
  const maxHeartRate = session?.max_heart_rate ?? computeMaxHR(points)

  // ── Calories ─────────────────────────────────────────────────────────────────
  const calories = session?.total_calories

  return {
    distance,
    duration,
    movingTime,
    avgSpeed,
    maxSpeed,
    elevationGain,
    elevationLoss,
    ...(avgHeartRate != null && { avgHeartRate }),
    ...(maxHeartRate != null && { maxHeartRate }),
    ...(calories != null && { calories }),
    startTime,
    endTime,
  }
}

// ── Fallback helpers (used only when session message is absent) ───────────────

function haversineTotal(points: TrackPoint[]): number {
  let d = 0
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], c = points[i]
    const dLat = ((c.lat - p.lat) * Math.PI) / 180
    const dLng = ((c.lng - p.lng) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((p.lat * Math.PI) / 180) * Math.cos((c.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
    d += 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }
  return d
}


function computeAvgHR(points: TrackPoint[]): number | undefined {
  const vals = points.map((p) => p.heartRate).filter((v): v is number => v != null)
  return vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : undefined
}

function computeMaxHR(points: TrackPoint[]): number | undefined {
  const vals = points.map((p) => p.heartRate).filter((v): v is number => v != null)
  return vals.length > 0 ? Math.max(...vals) : undefined
}
