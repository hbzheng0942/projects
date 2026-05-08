import type { MapStyleId } from '../types/canvas'
import type { StylePresetId } from '../templates/types'

export type Tier = 'anonymous' | 'free' | 'pro'
export type ExportFormat = 'png' | 'jpg' | 'webp'
export type GradientEncoding = 'none' | 'speed' | 'elevation' | 'heartRate'

export interface TierPermissions {
  allowedMapStyles: MapStyleId[]
  allowedPresets: StylePresetId[]
  canToggleMapLabels: boolean
  canUseAdvancedMode: boolean
  canCustomizeFontSize: boolean
  canUsePhotoBackground: boolean
  gradientEncodings: GradientEncoding[]
  canUseKmMarkers: boolean
  canUseCustomColors: boolean
  maxResolution: 1 | 2 | 3
  allowedFormats: ExportFormat[]
  canRemoveWatermark: boolean
  canBatchExport: boolean
  activityHistoryLimit: number | null
  multiActivityFileLimit: number | null
  canSaveActivity: boolean
}

export const FREE_MAP_STYLES: MapStyleId[] = [
  'noir',
  'dark',
  'monochrome',
  'outdoors',
  'blueprint',
  'whiteprint',
]

export const PRO_ONLY_MAP_STYLES: MapStyleId[] = [
  'arctic',
  'aureole',
  'blackprint',
  'bubblegum',
  'candy',
  'copper-oxide',
  'coral',
  'cyber-lime',
  'dusty',
  'golden',
  'icy-violet',
  'ivory',
  'lavender-print',
  'lavender',
  'midnight-aureole',
  'mint',
  'neon',
  'peach-blossom',
  'pistachio',
  'sand',
  'sand-sage',
  'sandstormink',
  'soviet-cartography',
  'tea-house',
  'moonlight',
  'sepia-antique',
  'parchment-fade',
  'voltage-red',
  'noir-signal',
  'cyanotype-grid',
  'harbor-gold',
  'decimal',
  'odyssey',
]
export const ALL_MAP_STYLES: MapStyleId[] = [...FREE_MAP_STYLES, ...PRO_ONLY_MAP_STYLES]

export const FREE_PRESETS: StylePresetId[] = [
  'midnight',
  'sunrise',
  'forest',
  'moonlight',
  'neon',
  'noir-luxe',
  'topo-ember',
  'paper',
]

export const PRO_ONLY_PRESETS: StylePresetId[] = [
  'decimal',
  'blueprint-grid',
  'white-minimal',
  'oxide-night',
  'coral-editorial',
  'violet-pulse',
  'blackprint-mono',
  'cyber-lime-flash',
  'neon-grid',
  'pistachio-air',
  'tea-house-film',
  'odyssey-signal',
  'photo-neon',
  'photo-warm',
  'photo-clean',
]
export const ALL_PRESETS: StylePresetId[] = [...FREE_PRESETS, ...PRO_ONLY_PRESETS]

export const TIER_PERMISSIONS: Record<Tier, TierPermissions> = {
  anonymous: {
    allowedMapStyles: FREE_MAP_STYLES,
    allowedPresets: FREE_PRESETS,
    canToggleMapLabels: true,
    canUseAdvancedMode: false,
    canCustomizeFontSize: false,
    canUsePhotoBackground: true,
    gradientEncodings: ['none', 'speed', 'elevation', 'heartRate'],
    canUseKmMarkers: true,
    canUseCustomColors: true,
    maxResolution: 1,
    allowedFormats: ['png'],
    canRemoveWatermark: false,
    canBatchExport: false,
    activityHistoryLimit: 0,
    multiActivityFileLimit: 10,
    canSaveActivity: false,
  },
  free: {
    allowedMapStyles: FREE_MAP_STYLES,
    allowedPresets: FREE_PRESETS,
    canToggleMapLabels: true,
    canUseAdvancedMode: false,
    canCustomizeFontSize: false,
    canUsePhotoBackground: true,
    gradientEncodings: ['none', 'speed', 'elevation', 'heartRate'],
    canUseKmMarkers: true,
    canUseCustomColors: true,
    maxResolution: 1,
    allowedFormats: ['png'],
    canRemoveWatermark: false,
    canBatchExport: false,
    activityHistoryLimit: 5,
    multiActivityFileLimit: 10,
    canSaveActivity: true,
  },
  pro: {
    allowedMapStyles: ALL_MAP_STYLES,
    allowedPresets: ALL_PRESETS,
    canToggleMapLabels: true,
    canUseAdvancedMode: true,
    canCustomizeFontSize: true,
    canUsePhotoBackground: true,
    gradientEncodings: ['none', 'speed', 'elevation', 'heartRate'],
    canUseKmMarkers: true,
    canUseCustomColors: true,
    maxResolution: 3,
    allowedFormats: ['png', 'jpg', 'webp'],
    canRemoveWatermark: true,
    canBatchExport: true,
    activityHistoryLimit: 50,
    multiActivityFileLimit: 100,
    canSaveActivity: true,
  },
}

export function isLocked<K extends keyof TierPermissions>(
  tier: Tier,
  feature: K,
  value?: unknown,
): boolean {
  const perm = TIER_PERMISSIONS[tier][feature]
  if (typeof perm === 'boolean') return !perm
  if (Array.isArray(perm) && value !== undefined) return !perm.includes(value as never)
  if (typeof perm === 'number' && typeof value === 'number') return value > perm
  return false
}
