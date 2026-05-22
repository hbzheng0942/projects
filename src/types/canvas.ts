export type CanvasPreset = '1:1' | '3:4' | '9:16' | '16:9'

export type EditorMode = 'map' | 'photo'

export interface CanvasSize {
  preset: CanvasPreset
  width: number
  height: number
}

export interface WidgetPosition {
  x: number
  y: number
  width: number
  height: number
}

export type WidgetType = 'distance' | 'time' | 'avgSpeed' | 'elevation' | 'heartRate' | 'speed' | 'calories'

export interface DataWidgetConfig {
  id: string
  type: WidgetType
  visible: boolean
  position: WidgetPosition
  label: string
}

export type MapStyleId =
  | 'arctic'
  | 'aureole'
  | 'aurora-radar'
  | 'bathymetric-cyan'
  | 'bubblegum'
  | 'candy'
  | 'dark'
  | 'dusty'
  | 'golden'
  | 'ivory'
  | 'lavender-print'
  | 'lavender'
  | 'midnight-aureole'
  | 'mint'
  | 'monochrome'
  | 'outdoors'
  | 'peach-blossom'
  | 'polar-hud'
  | 'primary-grid'
  | 'railway-annual'
  | 'riso-orchard'
  | 'sand'
  | 'sand-sage'
  | 'sandstormink'
  | 'screenprint-pop'
  | 'thermal-noir'
  | 'soviet-cartography'
  | 'blueprint'
  | 'whiteprint'
  | 'blackprint'
  | 'copper-oxide'
  | 'coral'
  | 'cyber-lime'
  | 'icy-violet'
  | 'neon'
  | 'pistachio'
  | 'tea-house'
  | 'moonlight'
  | 'sepia-antique'
  | 'parchment-fade'
  | 'voltage-red'
  | 'noir-signal'
  | 'cyanotype-grid'
  | 'harbor-gold'
  | 'inverted'
  | 'superman'
  | 'decimal'
  | 'odyssey'
  | 'noir'
  | 'satellite'

export type SportType = 'cycling' | 'running' | 'hiking' | 'other'

export interface TrailStyle {
  color: string
  thickness: number
  glowIntensity: number
}

export interface BackgroundConfig {
  type: 'solid' | 'gradient' | 'image'
  solidColor: string
  gradientColors: [string, string]
  gradientAngle: number
  imageUrl: string | null
  opacity: number
  adjustments: {
    brightness: number
    contrast: number
    blur: number
  }
  /** Pan/zoom crop for image background. x/y are object-position percentages (0..1, default 0.5); scale ≥ 1. */
  imageCrop?: { x: number; y: number; scale: number }
  /** Radial dark-edge vignette intensity (0 = off, 1 = strong). */
  vignette?: number
}
