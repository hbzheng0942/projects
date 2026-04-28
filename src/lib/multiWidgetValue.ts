import type { ActivitySetAggregates } from '../types/activitySet'
import { formatDistance, formatDuration, formatElevation, formatSpeed, formatCalories } from './format'

/** Aggregate-scoped widget types for multi-activity cards. */
export type MultiWidgetType =
  | 'totalDistance'
  | 'calculatedAvgSpeed'
  | 'totalTime'
  | 'totalElevGain'
  | 'mostActiveMonth'
  | 'totalCalories'
  | 'activityCount'
  | 'dateRange'
  | 'longestActivity'
  | 'fastestAvgSpeed'
  | 'highestSingleElevGain'

export interface MultiWidgetRenderValue {
  value: string
  unit: string
  icon: string
  defaultLabel: string
}

export function getMultiWidgetValue(
  type: MultiWidgetType,
  agg: ActivitySetAggregates,
): MultiWidgetRenderValue {
  switch (type) {
    case 'totalDistance':
      return {
        value: formatDistance(agg.totalDistance * 1000),
        unit: 'KM',
        icon: 'distance',
        defaultLabel: 'Total Distance',
      }
    case 'calculatedAvgSpeed': {
      const hours = agg.totalMovingTime / 3600
      const kmh = hours > 0 ? agg.totalDistance / hours : 0
      return {
        value: formatSpeed(kmh),
        unit: 'KM/H',
        icon: 'speed',
        defaultLabel: 'Avg Speed',
      }
    }
    case 'totalTime':
      return {
        value: formatDuration(agg.totalMovingTime),
        unit: '',
        icon: 'schedule',
        defaultLabel: 'Total Time',
      }
    case 'totalElevGain':
      return {
        value: formatElevation(agg.totalElevGain),
        unit: 'M',
        icon: 'trending_up',
        defaultLabel: 'Total Elev',
      }
    case 'mostActiveMonth':
      return {
        value: formatMonth(agg.mostActiveMonth),
        unit: '',
        icon: 'calendar_month',
        defaultLabel: 'Peak Month',
      }
    case 'totalCalories':
      return {
        value: formatCalories(agg.totalCalories),
        unit: 'KCAL',
        icon: 'local_fire_department',
        defaultLabel: 'Total Calories',
      }
    case 'activityCount':
      return {
        value: String(agg.activityCount),
        unit: '',
        icon: 'list_alt',
        defaultLabel: 'Activities',
      }
    case 'dateRange':
      return {
        value: formatDateRange(agg.dateRange),
        unit: '',
        icon: 'date_range',
        defaultLabel: 'Period',
      }
    case 'longestActivity':
      return {
        value: formatDistance(agg.longestDistanceKm * 1000),
        unit: 'KM',
        icon: 'straighten',
        defaultLabel: 'Longest',
      }
    case 'fastestAvgSpeed':
      return {
        value: formatSpeed(agg.fastestAvgSpeedKmh),
        unit: 'KM/H',
        icon: 'bolt',
        defaultLabel: 'Fastest Avg',
      }
    case 'highestSingleElevGain':
      return {
        value: formatElevation(agg.highestSingleElevGainM),
        unit: 'M',
        icon: 'terrain',
        defaultLabel: 'Biggest Climb',
      }
  }
}

function formatDateRange([startIso, endIso]: [string, string]): string {
  const a = new Date(startIso)
  const b = new Date(endIso)
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return '—'
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  const fmt = new Intl.DateTimeFormat('en-US', opts)
  const sameYear = a.getFullYear() === b.getFullYear()
  const aStr = fmt.format(a)
  const bStr = fmt.format(b)
  return sameYear
    ? `${aStr} – ${bStr}, ${b.getFullYear()}`
    : `${aStr} ${a.getFullYear()} – ${bStr} ${b.getFullYear()}`
}

function formatMonth(ym: string): string {
  if (!ym) return '—'
  const [y, m] = ym.split('-').map(Number)
  if (!y || !m) return ym
  const d = new Date(y, m - 1, 1)
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(d)
}

/** Ordered by priority: distance > speed > time > elev > peak month > calories > ... */
export const ALL_MULTI_WIDGET_TYPES: MultiWidgetType[] = [
  'totalDistance',
  'calculatedAvgSpeed',
  'totalTime',
  'totalElevGain',
  'mostActiveMonth',
  'totalCalories',
  'activityCount',
  'dateRange',
  'longestActivity',
  'fastestAvgSpeed',
  'highestSingleElevGain',
]

export const MULTI_WIDGET_LABELS: Record<MultiWidgetType, string> = {
  totalDistance: 'Total Distance',
  calculatedAvgSpeed: 'Avg Speed',
  totalTime: 'Total Time',
  totalElevGain: 'Total Elev Gain',
  mostActiveMonth: 'Peak Month',
  totalCalories: 'Total Calories',
  activityCount: 'Activity Count',
  dateRange: 'Date Range',
  longestActivity: 'Longest Activity',
  fastestAvgSpeed: 'Fastest Avg Speed',
  highestSingleElevGain: 'Biggest Climb',
}
