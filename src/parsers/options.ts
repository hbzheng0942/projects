import type { SportType } from '../types/canvas'

export interface ParseOptions {
  /** Manual sport selection from UI. Used only when file lacks sport metadata. */
  fallbackSportType?: SportType
}
