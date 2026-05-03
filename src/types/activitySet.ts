import type { ActivityData } from './activity'

export type ActivityId = string

export type MultiActivityType = 'ride' | 'run' | 'hike' | 'walk' | 'other'

export interface ActivityRecord {
  id: ActivityId
  fileName: string
  data: ActivityData | null
  activityType: MultiActivityType
  /** ISO timestamp of start; falls back to file added-at if missing. */
  startTime: string
  parseError?: string
  /** Original uploaded File — retained in-memory so save/export can upload its bytes. Not present for cloud-rehydrated records. */
  file?: File
}

export interface ActivitySetAggregates {
  totalDistance: number           // km
  totalMovingTime: number         // s
  totalElevGain: number           // m
  totalCalories: number           // kcal (0 if not available)
  activityCount: number
  dateRange: [string, string]     // ISO [earliest, latest]
  typeBreakdown: Record<MultiActivityType, number>
  longestDistanceKm: number
  fastestAvgSpeedKmh: number
  highestSingleElevGainM: number
  mostActiveMonth: string         // 'YYYY-MM' or ''
}

export interface ActivitySet {
  id: string
  activities: ActivityRecord[]    // ordered by startTime ASC
  activeIds: string[]             // serialized Set — Zustand-friendly
  aggregates: ActivitySetAggregates
}

export type TrailColorMode = 'uniform' | 'chronological' | 'heatmap' | 'neon' | 'aurora' | 'sunset'

export type MultiLayoutTemplate =
  | 'unified_canvas'
  | 'grid_atlas'
  | 'timeline_ribbon'
  | 'map_dominant'
  | 'split_magazine'
  | 'stats_hero'
  | 'cinematic_band'
  | 'atlas_wall'
  | 'contour_columns'
  | 'signal_cards'
  | 'elevation_story'
  | 'route_radar'
  | 'twin_panorama'
  | 'chrono_columns'
  | 'summit_board'
  | 'ledger_focus'

export type UploadMode = 'single' | 'multi'
