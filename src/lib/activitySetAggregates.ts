import type {
  ActivityRecord,
  ActivitySetAggregates,
  MultiActivityType,
} from '../types/activitySet'

const EMPTY_TYPE_BREAKDOWN: Record<MultiActivityType, number> = {
  ride: 0,
  run: 0,
  hike: 0,
  walk: 0,
  other: 0,
}

export function emptyAggregates(): ActivitySetAggregates {
  return {
    totalDistance: 0,
    totalMovingTime: 0,
    totalElevGain: 0,
    totalCalories: 0,
    activityCount: 0,
    dateRange: ['', ''],
    typeBreakdown: { ...EMPTY_TYPE_BREAKDOWN },
    longestDistanceKm: 0,
    fastestAvgSpeedKmh: 0,
    highestSingleElevGainM: 0,
    mostActiveMonth: '',
  }
}

export function computeAggregates(
  activities: ActivityRecord[],
  activeIds: string[],
): ActivitySetAggregates {
  const activeSet = new Set(activeIds)
  const active = activities.filter((a) => activeSet.has(a.id) && a.data && !a.parseError)

  if (active.length === 0) return emptyAggregates()

  let totalDistanceM = 0
  let totalMovingTime = 0
  let totalElevGain = 0
  let totalCalories = 0
  let longestDistanceM = 0
  let fastestAvgSpeedKmh = 0
  let highestSingleElevGainM = 0
  const typeBreakdown: Record<MultiActivityType, number> = { ...EMPTY_TYPE_BREAKDOWN }
  const monthCounts: Record<string, number> = {}
  const startDates: number[] = []

  for (const record of active) {
    const { data, activityType, startTime } = record
    if (!data) continue
    const s = data.summary

    totalDistanceM += s.distance
    totalMovingTime += s.movingTime || s.duration || 0
    totalElevGain += s.elevationGain || 0
    totalCalories += s.calories || 0

    if (s.distance > longestDistanceM) longestDistanceM = s.distance
    if ((s.avgSpeed || 0) > fastestAvgSpeedKmh) fastestAvgSpeedKmh = s.avgSpeed || 0
    if ((s.elevationGain || 0) > highestSingleElevGainM) {
      highestSingleElevGainM = s.elevationGain || 0
    }

    typeBreakdown[activityType] += 1

    if (startTime) {
      const t = Date.parse(startTime)
      if (!Number.isNaN(t)) {
        startDates.push(t)
        const month = startTime.slice(0, 7) // YYYY-MM
        monthCounts[month] = (monthCounts[month] || 0) + 1
      }
    }
  }

  startDates.sort((a, b) => a - b)
  const earliest = startDates.length ? new Date(startDates[0]).toISOString() : ''
  const latest = startDates.length ? new Date(startDates[startDates.length - 1]).toISOString() : ''

  let mostActiveMonth = ''
  let maxMonthCount = 0
  for (const [month, count] of Object.entries(monthCounts)) {
    if (count > maxMonthCount) {
      maxMonthCount = count
      mostActiveMonth = month
    }
  }

  return {
    totalDistance: totalDistanceM / 1000,
    totalMovingTime,
    totalElevGain,
    totalCalories,
    activityCount: active.length,
    dateRange: [earliest, latest],
    typeBreakdown,
    longestDistanceKm: longestDistanceM / 1000,
    fastestAvgSpeedKmh,
    highestSingleElevGainM,
    mostActiveMonth,
  }
}

/**
 * Union bounding box of active trails. Returns null when no active trail has coords.
 */
export function computeUnionBounds(
  activities: ActivityRecord[],
  activeIds: string[],
): { north: number; south: number; east: number; west: number } | null {
  const activeSet = new Set(activeIds)
  let north = -90
  let south = 90
  let east = -180
  let west = 180
  let any = false
  for (const r of activities) {
    if (!activeSet.has(r.id) || !r.data) continue
    const b = r.data.bounds
    if (b.north > north) north = b.north
    if (b.south < south) south = b.south
    if (b.east > east) east = b.east
    if (b.west < west) west = b.west
    any = true
  }
  return any ? { north, south, east, west } : null
}

/** Great-circle diagonal (km) for a bbox. */
export function bboxDiagonalKm(b: {
  north: number
  south: number
  east: number
  west: number
}): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.north - b.south)
  const dLng = toRad(b.east - b.west)
  const midLat = toRad((b.north + b.south) / 2)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(b.south)) * Math.cos(toRad(b.north)) * Math.sin(dLng / 2) ** 2 * Math.cos(midLat) ** 0
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}
