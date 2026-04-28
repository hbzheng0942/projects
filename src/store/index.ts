import { create } from 'zustand'
import type { ActivityData } from '../types/activity'
import type {
  MapStyleId,
  TrailStyle,
  CanvasSize,
  CanvasPreset,
  BackgroundConfig,
  DataWidgetConfig,
  WidgetPosition,
  WidgetType,
  SportType,
  EditorMode,
} from '../types/canvas'
import type {
  ActivityRecord,
  ActivitySet,
  MultiLayoutTemplate,
  TrailColorMode,
  UploadMode,
} from '../types/activitySet'
import { computeAggregates } from '../lib/activitySetAggregates'
import { MULTI_TEMPLATES } from '../templates/multiTemplates'
import type { MultiWidgetType } from '../lib/multiWidgetValue'
import {
  DEFAULT_TRAIL_STYLE,
  DEFAULT_BACKGROUND,
  DEFAULT_CANVAS_SIZE,
  CANVAS_SIZES,
  createDefaultWidgets,
} from '../lib/constants'
import type { TemplateId, StylePresetId } from '../templates/types'
import { TEMPLATES } from '../templates/templates'
import { STYLE_PRESETS } from '../templates/presets'
import { migrateAssignments, seedAssignments } from '../templates/applyTemplate'
import {
  createHistoryState,
  pushSnapshot,
  undoSnapshot,
  redoSnapshot,
  type DesignSnapshot,
} from './history'

export interface TrailSnapStore {
  // Activity
  activity: ActivityData | null
  isLoading: boolean
  parseError: string | null
  setActivity: (data: ActivityData) => void
  setLoading: (loading: boolean) => void
  setParseError: (error: string | null) => void

  // Map
  mapStyle: MapStyleId
  trailStyle: TrailStyle
  setMapStyle: (style: MapStyleId) => void
  setTrailColor: (color: string) => void
  setTrailThickness: (thickness: number) => void
  setGlowIntensity: (intensity: number) => void

  // Canvas
  canvasSize: CanvasSize
  background: BackgroundConfig
  setCanvasSize: (preset: CanvasPreset) => void
  setBackground: (bg: Partial<BackgroundConfig>) => void

  // Widgets
  mapWidget: WidgetPosition
  dataWidgets: DataWidgetConfig[]
  setMapWidgetPosition: (pos: Partial<WidgetPosition>) => void
  setDataWidgetPosition: (id: string, pos: Partial<WidgetPosition>) => void
  toggleWidgetVisibility: (id: string) => void
  updateWidgetLabel: (id: string, label: string) => void

  // UI
  selectedWidgetId: string | null
  exportDrawerOpen: boolean
  canvasZoom: number
  setSelectedWidget: (id: string | null) => void
  setExportDrawerOpen: (open: boolean) => void
  setCanvasZoom: (zoom: number) => void

  // Map instance ref (not serialized)
  mapInstance: import('mapbox-gl').Map | null
  setMapInstance: (map: import('mapbox-gl').Map | null) => void

  // ---------- Local-history slice (Phase 1) ----------
  /** IndexedDB activity row id (sha-256 of file). Null when nothing is loaded. */
  currentActivityId: string | null
  /** IndexedDB card row id for the active design. Null when nothing is loaded. */
  currentCardId: string | null
  setCurrentIds: (activityId: string | null, cardId: string | null) => void
  /**
   * Reload a previously-saved activity (and its latest card design) from
   * IndexedDB into the live store. Returns true on success.
   */
  hydrateFromHistory: (activityId: string) => Promise<boolean>

  // ---------- v2 slice (additive; legacy fields untouched) ----------
  templateId: TemplateId
  slotAssignments: Record<string, WidgetType | null>
  stylePresetId: StylePresetId
  advancedMode: boolean
  slotOverrides: Record<string, Partial<WidgetPosition>>
  selectedSlotIds: string[]
  /** Session-only memory of metric assignments that didn't fit when switching templates. */
  detachedAssignments: WidgetType[]

  setTemplate: (id: TemplateId) => void
  setSlotAssignment: (slotId: string, type: WidgetType | null) => void
  setStylePreset: (id: StylePresetId) => void
  setAdvancedMode: (on: boolean) => void
  setSlotOverride: (slotId: string, pos: Partial<WidgetPosition>) => void
  clearSlotOverrides: () => void
  setSelectedSlotIds: (ids: string[]) => void
  toggleSelectedSlotId: (id: string, additive: boolean) => void

  // Font color (null = follow trail color)
  fontColor: string | null
  setFontColor: (color: string | null) => void

  // Font size scale per role (1 = default)
  fontSizeScale: { hero: number; secondary: number; tertiary: number }
  setFontSizeScale: (role: 'hero' | 'secondary' | 'tertiary', scale: number) => void

  // Font visibility
  fontVisible: boolean
  setFontVisible: (on: boolean) => void

  // Hidden slot ids (deleted in advanced mode)
  hiddenSlotIds: string[]
  hideSlot: (id: string) => void
  restoreSlots: () => void

  // Custom canvas dimensions
  setCustomCanvasDimensions: (width: number, height: number) => void

  // Editor mode
  editorMode: EditorMode
  setEditorMode: (mode: EditorMode) => void

  // Sport type
  sportType: SportType
  setSportType: (type: SportType) => void

  // Map opacity
  mapOpacity: number
  setMapOpacity: (opacity: number) => void

  // Path elements
  kmMarkers: boolean
  setKmMarkers: (on: boolean) => void
  gradientEncoding: 'none' | 'speed' | 'elevation' | 'heartRate'
  setGradientEncoding: (encoding: 'none' | 'speed' | 'elevation' | 'heartRate') => void

  // Undo / redo
  _history: DesignSnapshot[]
  _historyIndex: number
  canUndo: boolean
  canRedo: boolean
  undo: () => void
  redo: () => void

  // ---------- Multi-Activity slice (isolated; no shared mutation with `activity`) ----------
  uploadMode: UploadMode
  setUploadMode: (mode: UploadMode) => void

  activitySet: ActivitySet | null
  setActivitySet: (records: ActivityRecord[]) => void
  addActivitiesToSet: (records: ActivityRecord[]) => void
  toggleActivity: (id: string) => void
  setActiveIds: (ids: string[]) => void
  clearActivitySet: () => void

  layoutTemplate: MultiLayoutTemplate
  setLayoutTemplate: (t: MultiLayoutTemplate) => void

  /** Per-slot aggregate-widget assignments for the active multi template. */
  multiSlotAssignments: Record<string, MultiWidgetType | null>
  setMultiSlotAssignment: (slotId: string, type: MultiWidgetType | null) => void

  trailColorMode: TrailColorMode
  setTrailColorMode: (m: TrailColorMode) => void

  splitPanelAuto: boolean
  setSplitPanelAuto: (on: boolean) => void

  parseProgress: { done: number; total: number } | null
  setParseProgress: (p: { done: number; total: number } | null) => void

  /** Map instances by slotId for multi-map exports (grid_atlas / split-panel). */
  multiMapInstances: Record<string, import('mapbox-gl').Map>
  registerMultiMapInstance: (slotId: string, map: import('mapbox-gl').Map | null) => void
}

function snap(s: TrailSnapStore): DesignSnapshot {
  return {
    mapStyle: s.mapStyle,
    trailStyle: { ...s.trailStyle },
    background: { ...s.background },
    templateId: s.templateId,
    slotAssignments: { ...s.slotAssignments },
    stylePresetId: s.stylePresetId,
    slotOverrides: { ...s.slotOverrides },
  }
}

function seedMultiAssignments(
  t: MultiLayoutTemplate,
): Record<string, MultiWidgetType | null> {
  const tmpl = MULTI_TEMPLATES[t]
  const slots = tmpl.layouts['1:1'].slots.filter((s) => s.role !== 'map')
  const defaults = tmpl.defaults as Record<string, MultiWidgetType>
  const out: Record<string, MultiWidgetType | null> = {}
  for (const s of slots) out[s.id] = defaults[s.id] ?? null
  return out
}

export const useStore = create<TrailSnapStore>((set) => ({
  // Activity
  activity: null,
  isLoading: false,
  parseError: null,
  setActivity: (data) => {
    const cs = DEFAULT_CANVAS_SIZE
    const mapW = Math.round(cs.width * 0.85)
    const mapH = Math.round(cs.height * 0.6)
    const defaultTemplateId: TemplateId = 'hero-stat'
    const defaultPresetId: StylePresetId = 'midnight'
    const preset = STYLE_PRESETS[defaultPresetId]
    set({
      activity: data,
      isLoading: false,
      parseError: null,
      // Reset DB ids — useFileUpload re-populates them after the IndexedDB
      // write completes; loadActivityById sets them directly.
      currentActivityId: null,
      currentCardId: null,
      // legacy widgets (v1 editor)
      mapWidget: {
        x: Math.round((cs.width - mapW) / 2),
        y: Math.round(cs.height * 0.08),
        width: mapW,
        height: mapH,
      },
      dataWidgets: createDefaultWidgets(cs.width, cs.height),
      // v2 defaults: default template + preset, seed slot assignments
      templateId: defaultTemplateId,
      slotAssignments: seedAssignments(defaultTemplateId),
      stylePresetId: defaultPresetId,
      advancedMode: false,
      slotOverrides: {},
      selectedSlotIds: [],
      detachedAssignments: [],
      // apply default preset's visual fields
      mapStyle: preset.mapStyle,
      trailStyle: { ...preset.trail },
      background: { ...preset.background },
    })
  },
  setLoading: (loading) => set({ isLoading: loading }),
  setParseError: (error) => set({ parseError: error }),

  // Map
  mapStyle: 'dark-matter',
  trailStyle: { ...DEFAULT_TRAIL_STYLE },
  setMapStyle: (style) => set((s) => ({ mapStyle: style, ...pushSnapshot(s._history, s._historyIndex, snap(s)) })),
  setTrailColor: (color) => set((s) => ({ trailStyle: { ...s.trailStyle, color }, ...pushSnapshot(s._history, s._historyIndex, snap(s)) })),
  setTrailThickness: (thickness) => set((s) => ({ trailStyle: { ...s.trailStyle, thickness }, ...pushSnapshot(s._history, s._historyIndex, snap(s)) })),
  setGlowIntensity: (intensity) => set((s) => ({ trailStyle: { ...s.trailStyle, glowIntensity: intensity }, ...pushSnapshot(s._history, s._historyIndex, snap(s)) })),

  // Canvas
  canvasSize: { ...DEFAULT_CANVAS_SIZE },
  background: { ...DEFAULT_BACKGROUND },
  setCanvasSize: (preset) =>
    set({ canvasSize: { ...CANVAS_SIZES[preset] }, slotOverrides: {}, selectedSlotIds: [] }),
  setBackground: (bg) => set((s) => ({ background: { ...s.background, ...bg }, ...pushSnapshot(s._history, s._historyIndex, snap(s)) })),

  // Widgets
  mapWidget: {
    x: Math.round((DEFAULT_CANVAS_SIZE.width - DEFAULT_CANVAS_SIZE.width * 0.85) / 2),
    y: Math.round(DEFAULT_CANVAS_SIZE.height * 0.08),
    width: Math.round(DEFAULT_CANVAS_SIZE.width * 0.85),
    height: Math.round(DEFAULT_CANVAS_SIZE.height * 0.6),
  },
  dataWidgets: createDefaultWidgets(DEFAULT_CANVAS_SIZE.width, DEFAULT_CANVAS_SIZE.height),
  setMapWidgetPosition: (pos) =>
    set((s) => ({ mapWidget: { ...s.mapWidget, ...pos } })),
  setDataWidgetPosition: (id, pos) =>
    set((s) => ({
      dataWidgets: s.dataWidgets.map((w) =>
        w.id === id ? { ...w, position: { ...w.position, ...pos } } : w
      ),
    })),
  toggleWidgetVisibility: (id) =>
    set((s) => ({
      dataWidgets: s.dataWidgets.map((w) =>
        w.id === id ? { ...w, visible: !w.visible } : w
      ),
    })),
  updateWidgetLabel: (id, label) =>
    set((s) => ({
      dataWidgets: s.dataWidgets.map((w) =>
        w.id === id ? { ...w, label } : w
      ),
    })),

  // UI
  selectedWidgetId: null,
  exportDrawerOpen: false,
  canvasZoom: 0.5,
  setSelectedWidget: (id) => set({ selectedWidgetId: id }),
  setExportDrawerOpen: (open) => set({ exportDrawerOpen: open }),
  setCanvasZoom: (zoom) => set({ canvasZoom: zoom }),

  // Map instance
  mapInstance: null,
  setMapInstance: (map) => set({ mapInstance: map }),

  // Local-history slice
  currentActivityId: null,
  currentCardId: null,
  setCurrentIds: (activityId, cardId) => set({ currentActivityId: activityId, currentCardId: cardId }),
  hydrateFromHistory: async (activityId) => {
    // Lazy-import to keep the store module free of Dexie at top level
    // (avoids loading IndexedDB code in environments that don't need it).
    const dbMod = await import('../lib/db/local')
    const { getActivity, getLatestCardForActivity, upsertCard, touchActivity } = dbMod
    const designMod = await import('../lib/db/serializeDesign')
    const rec = await getActivity(activityId)
    if (!rec) return false
    // Use the existing setActivity reducer so all defaults / aggregates
    // re-derive consistently. Then overlay the saved design on top.
    useStore.getState().setActivity(rec.parsed)
    let card = await getLatestCardForActivity(activityId)
    if (!card) {
      // Activity exists but has no card row yet — create one against the
      // freshly-defaulted design so subsequent edits have somewhere to save.
      card = {
        id: crypto.randomUUID(),
        activityId,
        design: designMod.serializeDesign(useStore.getState()),
        thumbnailDataUrl: null,
        updatedAt: Date.now(),
        cloudId: null,
      }
      await upsertCard(card)
    }
    const d = card.design
    set((s) => ({
      mapStyle: d.mapStyle,
      trailStyle: { ...d.trailStyle },
      background: { ...d.background },
      templateId: d.templateId,
      slotAssignments: { ...d.slotAssignments },
      stylePresetId: d.stylePresetId,
      slotOverrides: { ...d.slotOverrides },
      canvasSize: { ...d.canvasSize, preset: d.canvasSize.preset as typeof s.canvasSize.preset },
      fontColor: d.fontColor,
      mapOpacity: d.mapOpacity,
      kmMarkers: d.kmMarkers,
      gradientEncoding: d.gradientEncoding,
      editorMode: d.editorMode,
      currentActivityId: activityId,
      currentCardId: card!.id,
    }))
    await touchActivity(activityId)
    return true
  },

  // ---------- v2 slice ----------
  templateId: 'hero-stat',
  slotAssignments: seedAssignments('hero-stat'),
  stylePresetId: 'midnight',
  advancedMode: false,
  slotOverrides: {},
  selectedSlotIds: [],
  detachedAssignments: [],

  setTemplate: (id) =>
    set((s) => {
      if (s.templateId === id) return {}
      const { next, detached } = migrateAssignments(s.slotAssignments, s.templateId, id)
      const tmpl = TEMPLATES[id]
      const slots = tmpl.layouts['1:1'].slots.filter((sl) => sl.role !== 'map')
      const revived = [...s.detachedAssignments]
      for (const sl of slots) {
        if (next[sl.id]) continue
        if (revived.length === 0) break
        next[sl.id] = revived.shift()!
      }
      return {
        templateId: id,
        slotAssignments: next,
        detachedAssignments: [...revived, ...detached],
        slotOverrides: {},
        selectedSlotIds: [],
        ...pushSnapshot(s._history, s._historyIndex, snap(s)),
      }
    }),

  setSlotAssignment: (slotId, type) =>
    set((s) => {
      const next = { ...s.slotAssignments }
      // If the metric type is already assigned elsewhere, swap (prevents duplicates)
      if (type) {
        for (const key of Object.keys(next)) {
          if (next[key] === type && key !== slotId) {
            next[key] = s.slotAssignments[slotId] ?? null
          }
        }
      }
      next[slotId] = type
      return { slotAssignments: next }
    }),

  setStylePreset: (id) =>
    set((s) => {
      const p = STYLE_PRESETS[id]
      // In photo mode: preserve the user's background content (imageUrl / gradient colors / type)
      // but apply the preset's photo-tuned adjustments and vignette.
      // In map mode: fully replace background with preset's.
      const newBackground = s.editorMode === 'photo'
        ? {
            ...s.background,
            adjustments: { ...p.background.adjustments },
            vignette: p.background.vignette ?? 0,
          }
        : { ...p.background }
      return {
        stylePresetId: id,
        mapStyle: p.mapStyle,
        trailStyle: { ...p.trail },
        background: newBackground,
        fontColor: p.fontColor ?? null,
        ...pushSnapshot(s._history, s._historyIndex, snap(s)),
      }
    }),

  setAdvancedMode: (on) =>
    set(() => (on ? { advancedMode: true } : { advancedMode: false, slotOverrides: {} })),

  setSlotOverride: (slotId, pos) =>
    set((s) => ({
      slotOverrides: {
        ...s.slotOverrides,
        [slotId]: { ...s.slotOverrides[slotId], ...pos },
      },
    })),

  clearSlotOverrides: () => set({ slotOverrides: {} }),

  setSelectedSlotIds: (ids) => set({ selectedSlotIds: ids }),

  // Font color
  fontColor: null,
  setFontColor: (color) => set({ fontColor: color }),

  // Font size scale
  fontSizeScale: { hero: 1, secondary: 1, tertiary: 1 },
  setFontSizeScale: (role, scale) =>
    set((s) => ({ fontSizeScale: { ...s.fontSizeScale, [role]: scale } })),

  // Font visibility
  fontVisible: true,
  setFontVisible: (on) => set({ fontVisible: on }),

  // Hidden slots
  hiddenSlotIds: [],
  hideSlot: (id) => set((s) => ({ hiddenSlotIds: [...s.hiddenSlotIds.filter((x) => x !== id), id] })),
  restoreSlots: () => set({ hiddenSlotIds: [] }),

  // Custom canvas dimensions
  setCustomCanvasDimensions: (width, height) =>
    set((s) => ({ canvasSize: { ...s.canvasSize, width, height } })),

  // Editor mode
  editorMode: 'map',
  setEditorMode: (mode) =>
    set((s) => {
      // Switching to map mode resets background to the current preset's default
      // (clears any photo the user uploaded in photo mode)
      if (mode === 'map' && s.editorMode !== 'map') {
        const preset = STYLE_PRESETS[s.stylePresetId]
        return { editorMode: mode, background: { ...preset.background } }
      }
      return { editorMode: mode }
    }),

  // Sport type
  sportType: 'cycling',
  setSportType: (type) => set({ sportType: type }),

  // Map opacity
  mapOpacity: 1,
  setMapOpacity: (opacity) => set({ mapOpacity: opacity }),

  // Path elements
  kmMarkers: false,
  setKmMarkers: (on) => set({ kmMarkers: on }),
  gradientEncoding: 'none',
  setGradientEncoding: (encoding) => set({ gradientEncoding: encoding }),

  // Undo / redo
  ...createHistoryState(),
  undo: () =>
    set((s) => {
      const { snapshot, ...histState } = undoSnapshot(s._history, s._historyIndex)
      if (!snapshot) return histState
      return { ...histState, ...snapshot }
    }),
  redo: () =>
    set((s) => {
      const { snapshot, ...histState } = redoSnapshot(s._history, s._historyIndex)
      if (!snapshot) return histState
      return { ...histState, ...snapshot }
    }),

  toggleSelectedSlotId: (id, additive) =>
    set((s) => {
      if (!additive) return { selectedSlotIds: [id] }
      const has = s.selectedSlotIds.includes(id)
      return {
        selectedSlotIds: has
          ? s.selectedSlotIds.filter((x) => x !== id)
          : [...s.selectedSlotIds, id],
      }
    }),

  // ---------- Multi-Activity slice ----------
  uploadMode: 'single',
  setUploadMode: (mode) => set({ uploadMode: mode }),

  activitySet: null,
  setActivitySet: (records) => {
    const sorted = [...records].sort((a, b) => a.startTime.localeCompare(b.startTime))
    const activeIds = sorted.filter((r) => !r.parseError && r.data).map((r) => r.id)
    const aggregates = computeAggregates(sorted, activeIds)
    set({
      activitySet: {
        id: `set-${Date.now()}`,
        activities: sorted,
        activeIds,
        aggregates,
      },
      layoutTemplate: 'unified_canvas',
      trailColorMode: 'uniform',
      splitPanelAuto: false,
      multiSlotAssignments: seedMultiAssignments('unified_canvas'),
    })
  },
  addActivitiesToSet: (records) =>
    set((s) => {
      if (!s.activitySet) return {}
      const existingIds = new Set(s.activitySet.activities.map((r) => r.id))
      const fresh = records.filter((r) => !existingIds.has(r.id))
      const merged = [...s.activitySet.activities, ...fresh].sort((a, b) =>
        a.startTime.localeCompare(b.startTime),
      )
      const activeIds = [
        ...s.activitySet.activeIds,
        ...fresh.filter((r) => !r.parseError && r.data).map((r) => r.id),
      ]
      const aggregates = computeAggregates(merged, activeIds)
      return {
        activitySet: { ...s.activitySet, activities: merged, activeIds, aggregates },
      }
    }),
  toggleActivity: (id) =>
    set((s) => {
      if (!s.activitySet) return {}
      const has = s.activitySet.activeIds.includes(id)
      const activeIds = has
        ? s.activitySet.activeIds.filter((x) => x !== id)
        : [...s.activitySet.activeIds, id]
      const aggregates = computeAggregates(s.activitySet.activities, activeIds)
      return { activitySet: { ...s.activitySet, activeIds, aggregates } }
    }),
  setActiveIds: (ids) =>
    set((s) => {
      if (!s.activitySet) return {}
      const aggregates = computeAggregates(s.activitySet.activities, ids)
      return { activitySet: { ...s.activitySet, activeIds: ids, aggregates } }
    }),
  clearActivitySet: () =>
    set({
      activitySet: null,
      splitPanelAuto: false,
      parseProgress: null,
      multiMapInstances: {},
    }),

  layoutTemplate: 'unified_canvas',
  setLayoutTemplate: (t) =>
    set({ layoutTemplate: t, multiSlotAssignments: seedMultiAssignments(t) }),

  multiSlotAssignments: seedMultiAssignments('unified_canvas'),
  setMultiSlotAssignment: (slotId, type) =>
    set((s) => ({
      multiSlotAssignments: { ...s.multiSlotAssignments, [slotId]: type },
    })),

  trailColorMode: 'uniform',
  setTrailColorMode: (m) => set({ trailColorMode: m }),

  splitPanelAuto: false,
  setSplitPanelAuto: (on) => set({ splitPanelAuto: on }),

  parseProgress: null,
  setParseProgress: (p) => set({ parseProgress: p }),

  multiMapInstances: {},
  registerMultiMapInstance: (slotId, map) =>
    set((s) => {
      const next = { ...s.multiMapInstances }
      if (map) next[slotId] = map
      else delete next[slotId]
      return { multiMapInstances: next }
    }),
}))

export type { ActivityRecord, ActivitySet } from '../types/activitySet'

// Dev-only: expose store on window for preview testing
if (import.meta.env.DEV) {
  ;(window as unknown as Record<string, unknown>).__trailStore = useStore
}
