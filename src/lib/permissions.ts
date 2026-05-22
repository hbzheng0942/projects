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
  'inverted',
  'monochrome',
  'outdoors',
  'blueprint',
  'whiteprint',
  'neon',
  'moonlight',
  'sepia-antique',
  'cyber-lime',
  'noir-signal',
  'decimal',
  'lavender',
]

export const PRO_ONLY_MAP_STYLES: MapStyleId[] = [
  'arctic',
  'aureole',
  'aurora-radar',
  'bathymetric-cyan',
  'blackprint',
  'bubblegum',
  'candy',
  'copper-oxide',
  'coral',
  'dusty',
  'golden',
  'icy-violet',
  'ivory',
  'lavender-print',
  'midnight-aureole',
  'mint',
  'peach-blossom',
  'pistachio',
  'polar-hud',
  'primary-grid',
  'railway-annual',
  'riso-orchard',
  'sand',
  'sand-sage',
  'sandstormink',
  'screenprint-pop',
  'soviet-cartography',
  'tea-house',
  'thermal-noir',
  'parchment-fade',
  'voltage-red',
  'cyanotype-grid',
  'harbor-gold',
  'superman',
  'odyssey',
]
export const ALL_MAP_STYLES: MapStyleId[] = [...FREE_MAP_STYLES, ...PRO_ONLY_MAP_STYLES]

export const FREE_PRESETS: StylePresetId[] = [
  'midnight',
  'neon-grid',
  'decimal',
  'paper',
  'lavender',
  'blueprint-grid',
  'antique',
  'bumblebee',
  'cyber-lime-flash',
  'sunrise',
  'forest',
  'moonlight',
  'photo-neon',
  'photo-warm',
  'photo-clean',
]

export const PRO_ONLY_PRESETS: StylePresetId[] = [
  'white-minimal',
  'oxide-night',
  'coral-editorial',
  'topo-ember',
  'noir-luxe',
  'violet-pulse',
  'blackprint-mono',
  'cyber-lime-flash',
  'pistachio-air',
  'tea-house-film',
  'odyssey-signal',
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
