import type {
  CanvasPreset,
  CanvasSize,
  MapStyleId,
  TrailStyle,
  BackgroundConfig,
  WidgetType,
  EditorMode,
} from '../types/canvas'
import type { MultiLayoutTemplate, TrailColorMode } from '../types/activitySet'

export type SlotRole = 'map' | 'hero' | 'secondary' | 'tertiary'

export type TemplateId =
  | 'hero-stat'
  | 'map-dominant'
  | 'story-vertical'
  | 'minimal'
  | 'data-dense'
  | 'magazine'
  | 'cinematic-band'
  | 'atlas-grid'
  | 'diagonal-hero'
  | 'twin-panel'
  | 'summit-focus'
  | 'route-chip'
  | 'horizon-strip'
  | 'postcard'
  | 'pulse-columns'
  | 'terrain-ledger'

export type StylePresetId =
  | 'midnight'
  | 'sunrise'
  | 'forest'
  | 'lavender'
  | 'moonlight'
  | 'neon'
  | 'paper'
  | 'decimal'
  | 'antique'
  | 'blueprint-grid'
  | 'bumblebee'
  | 'white-minimal'
  | 'oxide-night'
  | 'coral-editorial'
  | 'violet-pulse'
  | 'photo-neon'
  | 'photo-warm'
  | 'photo-clean'
  | 'blackprint-mono'
  | 'cyber-lime-flash'
  | 'neon-grid'
  | 'pistachio-air'
  | 'tea-house-film'
  | 'odyssey-signal'
  | 'noir-luxe'
  | 'topo-ember'

/**
 * A slot is a named rectangular region inside a template. The rect is
 * normalized (0..1) against the current canvas size, so the same slot
 * definition re-flows automatically when the aspect ratio changes.
 *
 * Slots with role='map' accept only the map widget; metric slots accept
 * any WidgetType unless the `accepts` whitelist is set.
 */
export interface Slot {
  id: string
  role: SlotRole
  rect: { x: number; y: number; w: number; h: number }
  /** Optional per-slot font size multiplier applied on top of role defaults. */
  fontScale?: number
  textAlign?: 'left' | 'center' | 'right'
  accepts?: WidgetType[] | 'map-only'
}

export interface TemplateLayout {
  slots: Slot[]
}

export interface Template {
  id: TemplateId
  name: string
  description: string
  /** One hand-tuned layout per aspect ratio. */
  layouts: Record<CanvasPreset, TemplateLayout>
  /** Caps enforced in the UI to prevent over-stuffing. */
  slotCaps: { hero: number; secondary: number; tertiary: number }
  /** Default slotId → metric assignment applied on first pick. */
  defaults: Record<string, WidgetType>
  /** Watermark positioning per aspect ratio. */
  watermarkPositions: Record<CanvasPreset, { x: number; y: number }>
}

export interface StylePreset {
  id: StylePresetId
  name: string
  description: string
  mapStyle: MapStyleId
  trail: TrailStyle
  background: BackgroundConfig
  /** Visual-only background for preset cards; the real canvas still uses `background`. */
  thumbnailBackground: {
    type: 'solid' | 'gradient'
    solidColor: string
    gradientColors: [string, string]
    gradientAngle?: number
  }
  typography: {
    headlineFamily: string
    bodyFamily: string
    primaryColor: string
    onSurfaceColor: string
  }
  /** Optional text color override applied when the preset is selected. */
  fontColor?: string
  /** Optional visual overrides when the same preset is applied in multi-activity mode. */
  multi?: {
    mapStyle?: MapStyleId
    trail?: Partial<TrailStyle>
    background?: BackgroundConfig
    fontColor?: string | null
    typography?: Partial<StylePreset['typography']>
    trailColorMode?: TrailColorMode
  }
  /** Optional layout recommendation for this visual style. */
  layoutHint?: TemplateId
  /** Optional multi-activity layout recommendation for this visual style. */
  multiLayoutHint?: MultiLayoutTemplate
  /** Optional multi-activity trail coloring recommendation. */
  multiTrailColorMode?: TrailColorMode
  /** Optional filter hints for the presets flyout. */
  moods?: Array<'dark' | 'neon' | 'light' | 'vintage' | 'pop' | 'sketch'>
  /** If set, preset only appears in the specified editor mode. Absent = both modes. */
  editorMode?: EditorMode
}

/**
 * A Slot resolved against a concrete canvas size — ready to render
 * with absolute pixel coordinates and typography.
 */
export interface ResolvedSlot {
  slot: Slot
  px: { x: number; y: number; w: number; h: number }
  fontPx: number
}

export type ResolvedLayout = Record<string, ResolvedSlot>

export type { CanvasPreset, CanvasSize, WidgetType }
