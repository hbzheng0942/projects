import type { ActivitySummary } from '../types/activity'
import type { WidgetType } from '../types/canvas'
import {
  formatDistance,
  formatDuration,
  formatElevation,
  formatHeartRate,
  formatSpeed,
  formatCalories,
} from './format'

export interface WidgetRenderValue {
  value: string
  unit: string
  icon: string
  defaultLabel: string
}

/**
 * Pure helper used by both the legacy DataWidget and the new SlotView.
 * Takes a metric type + activity summary and returns formatted value + unit
 * + icon name + a default label, so callers only need to know the type.
 */
export function getWidgetValue(
  type: WidgetType,
  summary: ActivitySummary,
): WidgetRenderValue {
  switch (type) {
    case 'distance':
      return {
        value: formatDistance(summary.distance),
        unit: 'KM',
        icon: 'distance',
        defaultLabel: 'Distance',
      }
    case 'time':
      return {
        value: formatDuration(summary.movingTime || summary.duration),
        unit: '',
        icon: 'schedule',
        defaultLabel: 'Time',
      }
    case 'avgSpeed':
      return {
        value: formatSpeed(summary.avgSpeed),
        unit: 'KM/H',
        icon: 'speed',
        defaultLabel: 'Avg Speed',
      }
    case 'elevation':
      return {
        value: formatElevation(summary.elevationGain),
        unit: 'M',
        icon: 'trending_up',
        defaultLabel: 'Elev Gain',
      }
    case 'heartRate':
      return {
        value: formatHeartRate(summary.avgHeartRate),
        unit: 'BPM',
        icon: 'favorite',
        defaultLabel: 'Heart Rate',
      }
    case 'speed':
      return {
        value: formatSpeed(summary.maxSpeed),
        unit: 'KM/H',
        icon: 'bolt',
        defaultLabel: 'Max Speed',
      }
    case 'calories':
      return {
        value: formatCalories(summary.calories),
        unit: 'KCAL',
        icon: 'local_fire_department',
        defaultLabel: 'Calories',
      }
  }
}

export const ALL_WIDGET_TYPES: WidgetType[] = [
  'distance',
  'avgSpeed',
  'time',
  'speed',
  'elevation',
  'heartRate',
  'calories',
]
