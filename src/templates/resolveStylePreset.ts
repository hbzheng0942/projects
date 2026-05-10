import type { UploadMode } from '../types/activitySet'
import type { StylePreset } from './types'
import type { TrailStyle } from '../types/canvas'

export function resolveStylePreset(preset: StylePreset, uploadMode: UploadMode) {
  const multi = uploadMode === 'multi' ? preset.multi : undefined
  const multiBaseTrail = uploadMode === 'multi' ? defaultMultiTrail(preset.trail) : preset.trail
  return {
    mapStyle: multi?.mapStyle ?? preset.mapStyle,
    trail: { ...multiBaseTrail, ...(multi?.trail ?? {}) },
    background: multi?.background ?? preset.background,
    fontColor: multi?.fontColor ?? preset.fontColor ?? null,
    typography: { ...preset.typography, ...(multi?.typography ?? {}) },
    trailColorMode: multi?.trailColorMode ?? preset.multiTrailColorMode,
  }
}

function defaultMultiTrail(trail: TrailStyle): TrailStyle {
  return {
    ...trail,
    thickness: Math.max(1.8, roundOneDecimal(trail.thickness * 0.82)),
    glowIntensity: Math.max(0, roundOneDecimal(Math.min(trail.glowIntensity * 0.68, 3.2))),
  }
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}
