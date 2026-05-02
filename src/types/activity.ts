export interface TrackPoint {
  lat: number
  lng: number
  elevation?: number
  time?: string
  heartRate?: number
  speed?: number
}

export interface ActivitySummary {
  distance: number        // meters
  duration: number        // seconds
  movingTime: number      // seconds
  avgSpeed: number        // km/h
  maxSpeed: number        // km/h
  elevationGain: number   // meters
  elevationLoss: number   // meters
  avgHeartRate?: number   // bpm
  maxHeartRate?: number   // bpm
  calories?: number       // kcal
  startTime?: string
  endTime?: string
}

export interface ActivityData {
  fileName: string
  trackPoints: TrackPoint[]
  summary: ActivitySummary
  bounds: {
    north: number
    south: number
    east: number
    west: number
  }
  geojson: GeoJSON.Feature<GeoJSON.LineString>
  /** Raw sport hint extracted from file (e.g. 'cycling', 'running', 'hiking'). */
  sportHint?: string
}
