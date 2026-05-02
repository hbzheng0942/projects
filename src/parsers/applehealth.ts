import type { ActivityData } from '../types/activity'

// Apple Health workout activity type → sport hint string
const AH_ACTIVITY_TYPE_MAP: Record<string, string> = {
  HKWorkoutActivityTypeCycling: 'cycling',
  HKWorkoutActivityTypeRunning: 'running',
  HKWorkoutActivityTypeWalking: 'walking',
  HKWorkoutActivityTypeHiking: 'hiking',
  HKWorkoutActivityTypeSwimming: 'swimming',
  HKWorkoutActivityTypeTraditionalStrengthTraining: 'strength',
  HKWorkoutActivityTypeYoga: 'yoga',
  HKWorkoutActivityTypeFunctionalStrengthTraining: 'strength',
  HKWorkoutActivityTypeElliptical: 'elliptical',
  HKWorkoutActivityTypeStairClimbing: 'stairClimbing',
  HKWorkoutActivityTypeCrossTraining: 'crossTraining',
  HKWorkoutActivityTypeRowing: 'rowing',
  HKWorkoutActivityTypeSoccer: 'soccer',
  HKWorkoutActivityTypeBasketball: 'basketball',
  HKWorkoutActivityTypeTennis: 'tennis',
  HKWorkoutActivityTypeSkiing: 'skiing',
  HKWorkoutActivityTypeCoreTraining: 'coreTraining',
}

// Canonical unit conversions → SI base units (meters, seconds)
function toMeters(value: number, unit: string): number {
  switch (unit.toLowerCase()) {
    case 'km':
      return value * 1000
    case 'mi':
      return value * 1609.344
    case 'm':
      return value
    default:
      return value
  }
}

function toSeconds(value: number, unit: string): number {
  switch (unit.toLowerCase()) {
    case 'min':
      return value * 60
    case 'hr':
      return value * 3600
    case 's':
    case 'sec':
      return value
    default:
      return value
  }
}

function toKcal(value: number, unit: string): number {
  switch (unit.toLowerCase()) {
    case 'kcal':
    case 'cal':
      return value
    case 'j':
      return value / 4184
    case 'kj':
      return value / 4.184
    default:
      return value
  }
}

/**
 * Parse Apple Health export.xml.
 *
 * Apple Health exports do not embed GPS coordinates in the XML — route data
 * lives in separate GPX files inside the zip. This parser extracts the first
 * <Workout> element's aggregated statistics (distance, duration, heart rate,
 * calories) directly from the XML attributes. trackPoints will be empty and
 * geojson will be an empty LineString.
 *
 * Field sources per <Workout> element:
 *   duration / durationUnit           → movingTime + duration (same value; no pause data)
 *   totalDistance / totalDistanceUnit → distance
 *   totalEnergyBurned / *Unit         → calories
 *   startDate / endDate               → startTime / endTime (ISO-8601 in local tz)
 *   workoutActivityType               → sportHint
 *
 * Heart rate from nested:
 *   <WorkoutStatistics type="HKQuantityTypeIdentifierHeartRate"
 *                      average="..." maximum="..." unit="count/min"/>
 */
export function parseAppleHealthXML(text: string, fileName: string): ActivityData {
  const dom = new DOMParser().parseFromString(text, 'text/xml')

  const parseError = dom.querySelector('parsererror')
  if (parseError) {
    throw new Error('Invalid XML: ' + parseError.textContent?.split('\n')[0])
  }

  const workout = dom.querySelector('Workout')
  if (!workout) {
    throw new Error('No <Workout> element found in Apple Health export')
  }

  // Duration
  const rawDuration = parseFloat(workout.getAttribute('duration') ?? '0')
  const durationUnit = workout.getAttribute('durationUnit') ?? 'min'
  const durationSec = toSeconds(rawDuration, durationUnit)

  // Distance
  const rawDistance = parseFloat(workout.getAttribute('totalDistance') ?? '0')
  const distanceUnit = workout.getAttribute('totalDistanceUnit') ?? 'km'
  const distanceM = toMeters(rawDistance, distanceUnit)

  // Calories
  const rawCalories = parseFloat(workout.getAttribute('totalEnergyBurned') ?? '0')
  const caloriesUnit = workout.getAttribute('totalEnergyBurnedUnit') ?? 'kcal'
  const calories = toKcal(rawCalories, caloriesUnit)

  // Timestamps (Apple exports local-timezone ISO-8601: "2024-03-15 08:32:00 -0700")
  const startTime = isoNormalize(workout.getAttribute('startDate') ?? undefined)
  const endTime = isoNormalize(workout.getAttribute('endDate') ?? undefined)

  // Sport hint
  const ahType = workout.getAttribute('workoutActivityType') ?? ''
  const sportHint = AH_ACTIVITY_TYPE_MAP[ahType] ?? (ahType.replace('HKWorkoutActivityType', '').toLowerCase() || undefined)

  // Heart rate from <WorkoutStatistics>
  let avgHeartRate: number | undefined
  let maxHeartRate: number | undefined
  const stats = workout.querySelectorAll('WorkoutStatistics')
  for (const stat of stats) {
    if (stat.getAttribute('type') === 'HKQuantityTypeIdentifierHeartRate') {
      const avg = parseFloat(stat.getAttribute('average') ?? '')
      const max = parseFloat(stat.getAttribute('maximum') ?? '')
      if (!isNaN(avg) && avg > 0) avgHeartRate = Math.round(avg)
      if (!isNaN(max) && max > 0) maxHeartRate = Math.round(max)
      break
    }
  }

  // avgSpeed from distance + movingTime (km/h)
  const avgSpeed = durationSec > 0 ? (distanceM / 1000) / (durationSec / 3600) : 0

  const summary = {
    distance: distanceM,
    duration: durationSec,
    movingTime: durationSec,
    avgSpeed,
    maxSpeed: 0,
    elevationGain: 0,
    elevationLoss: 0,
    ...(avgHeartRate != null ? { avgHeartRate } : {}),
    ...(maxHeartRate != null ? { maxHeartRate } : {}),
    ...(calories > 0 ? { calories: Math.round(calories) } : {}),
    startTime,
    endTime,
  }

  const geojson: GeoJSON.Feature<GeoJSON.LineString> = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: [] },
  }

  return {
    fileName,
    trackPoints: [],
    summary,
    bounds: { north: 0, south: 0, east: 0, west: 0 },
    geojson,
    sportHint,
  }
}

// Normalize "2024-03-15 08:32:00 -0700" → "2024-03-15T08:32:00-07:00"
function isoNormalize(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  // Already ISO-8601 with T separator
  if (raw.includes('T')) return raw
  // "YYYY-MM-DD HH:MM:SS ±HHMM" or "YYYY-MM-DD HH:MM:SS ±HH:MM"
  const m = raw.match(/^(\d{4}-\d{2}-\d{2})\s(\d{2}:\d{2}:\d{2})\s([+-]\d{2}:?\d{2})$/)
  if (m) {
    const tz = m[3].includes(':') ? m[3] : m[3].slice(0, 3) + ':' + m[3].slice(3)
    return `${m[1]}T${m[2]}${tz}`
  }
  return raw
}
