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
import {
  MULTI_TEMPLATES,
  coerceMultiTemplateForEditorMode,
} from '../templates/multiTemplates'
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
import { resolveStylePreset } from '../templates/resolveStylePreset'
import { migrateAssignments, seedAssignments } from '../templates/applyTemplate'
import {
  createHistoryState,
  pushSnapshot,
  undoSnapshot,
  redoSnapshot,
  type DesignSnapshot,
} from './history'

const DEFAULT_TEMPLATE_ID: TemplateId = 'hero-stat'
const DEFAULT_PRESET_ID: StylePresetId = 'midnight'
const DEFAULT_PRESET = STYLE_PRESETS[DEFAULT_PRESET_ID]
const INITIAL_SNAPSHOT: DesignSnapshot = {
  mapStyle: DEFAULT_PRESET.mapStyle,
  trailStyle: { ...DEFAULT_PRESET.trail },
  background: { ...DEFAULT_PRESET.background },
  templateId: DEFAULT_TEMPLATE_ID,
  slotAssignments: seedAssignments(DEFAULT_TEMPLATE_ID),
  stylePresetId: DEFAULT_PRESET_ID,
  slotOverrides: {},
  hiddenSlotIds: [],
}

export interface TrailSnapStore {
  // Activity
  activity: ActivityData | null
  /** Original uploaded File — needed to upload the raw blob to Supabase on export. */
  currentFile: File | null
  /** SHA-256 hex of currentFile bytes; doubles as the cloud activities.id. */
  currentFileHash: string | null
  /** Cloud cards.id for the currently-edited card (assigned on first export or on hydrate). */
  currentCardId: string | null
  isLoading: boolean
  parseError: string | null
  setActivity: (data: ActivityData) => void
  setActivityFile: (file: File | null, hash: string | null) => void
  setCurrentCardId: (id: string | null) => void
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
  authGateOpen: boolean
  upgradeModalOpen: boolean
  upgradeModalFeature: string | null
  canvasZoom: number
  removeWatermark: boolean
  setSelectedWidget: (id: string | null) => void
  setExportDrawerOpen: (open: boolean) => void
  setAuthGateOpen: (open: boolean) => void
  setUpgradeModal: (open: boolean, feature?: string | null) => void
  setCanvasZoom: (zoom: number) => void
  setRemoveWatermark: (v: boolean) => void

  // Left flyout panel
  flyoutPanel: 'presets' | 'layouts' | 'mapStyles' | null
  setFlyoutPanel: (panel: 'presets' | 'layouts' | 'mapStyles' | null) => void
  flyoutHotzone: boolean
  setFlyoutHotzone: (on: boolean) => void

  // Map instance ref (not serialized)
  mapInstance: import('maplibre-gl').Map | null
  setMapInstance: (map: import('maplibre-gl').Map | null) => void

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
  showActivityMeta: boolean
  setShowActivityMeta: (on: boolean) => void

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
  sportTypeExplicit: boolean
  setSportType: (type: SportType) => void

  // Map opacity
  mapOpacity: number
  setMapOpacity: (opacity: number) => void

  // Map labels visibility
  mapLabels: boolean
  setMapLabels: (on: boolean) => void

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
  /** Like setActivitySet but does not reset layout/colorMode/slot assignments. Used when hydrating a saved card. */
  setActivitySetPreserveDesign: (records: ActivityRecord[]) => void
  addActivitiesToSet: (records: ActivityRecord[]) => void
  toggleActivity: (id: string) => void
  removeActivity: (id: string) => void
  selectedActivityId: string | null
  setSelectedActivityId: (id: string | null) => void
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
  multiMapInstances: Record<string, import('maplibre-gl').Map>
  registerMultiMapInstance: (slotId: string, map: import('maplibre-gl').Map | null) => void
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
    hiddenSlotIds: [...s.hiddenSlotIds],
  }
}

function pushNextSnapshot(
  s: TrailSnapStore,
  patch: Partial<TrailSnapStore>,
): { _history: DesignSnapshot[]; _historyIndex: number; canUndo: boolean; canRedo: boolean } {
  const next = { ...s, ...patch } as TrailSnapStore
  return pushSnapshot(s._history, s._historyIndex, snap(next))
}

function seedMultiAssignments(
  t: MultiLayoutTemplate,
): Record<string, MultiWidgetType | null> {
  const tmpl = MULTI_TEMPLATES[t]
  const slotIds = new Set<string>()
  for (const layout of Object.values(tmpl.layouts)) {
    for (const slot of layout.slots) {
      if (slot.role !== 'map') slotIds.add(slot.id)
    }
  }
  const defaults = tmpl.defaults as Record<string, MultiWidgetType>
  const out: Record<string, MultiWidgetType | null> = {}
  for (const id of slotIds) out[id] = defaults[id] ?? null
  return out
}

export const useStore = create<TrailSnapStore>((set) => ({
  // Activity
  activity: null,
  currentFile: null,
  currentFileHash: null,
  currentCardId: null,
  isLoading: false,
  parseError: null,
  setActivity: (data) => {
    const cs = DEFAULT_CANVAS_SIZE
    const mapW = Math.round(cs.width * 0.85)
    const mapH = Math.round(cs.height * 0.6)
    const defaultTemplateId: TemplateId = DEFAULT_TEMPLATE_ID
    const defaultPresetId: StylePresetId = DEFAULT_PRESET_ID
    const preset = STYLE_PRESETS[defaultPresetId]
    set({
      activity: data,
      isLoading: false,
      parseError: null,
      // currentCardId is reset here; upload flow + hydrate flow set it back.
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
      hiddenSlotIds: [],
      _history: [INITIAL_SNAPSHOT],
      _historyIndex: 0,
      canUndo: false,
      canRedo: false,
    })
  },
  setActivityFile: (file, hash) => set({ currentFile: file, currentFileHash: hash }),
  setCurrentCardId: (id) => set({ currentCardId: id }),
  setLoading: (loading) => set({ isLoading: loading }),
  setParseError: (error) => set({ parseError: error }),

  // Map
  mapStyle: 'dark',
  trailStyle: { ...DEFAULT_TRAIL_STYLE },
  setMapStyle: (style) => set((s) => {
    const patch: Partial<TrailSnapStore> = { mapStyle: style }
    return { ...patch, ...pushNextSnapshot(s, patch) }
  }),
  setTrailColor: (color) => set((s) => {
    const patch: Partial<TrailSnapStore> = { trailStyle: { ...s.trailStyle, color } }
    return { ...patch, ...pushNextSnapshot(s, patch) }
  }),
  setTrailThickness: (thickness) => set((s) => {
    const patch: Partial<TrailSnapStore> = { trailStyle: { ...s.trailStyle, thickness } }
    return { ...patch, ...pushNextSnapshot(s, patch) }
  }),
  setGlowIntensity: (intensity) => set((s) => {
    const patch: Partial<TrailSnapStore> = { trailStyle: { ...s.trailStyle, glowIntensity: intensity } }
    return { ...patch, ...pushNextSnapshot(s, patch) }
  }),

  // Canvas
  canvasSize: { ...DEFAULT_CANVAS_SIZE },
  background: { ...DEFAULT_BACKGROUND },
  setCanvasSize: (preset) =>
    set({ canvasSize: { ...CANVAS_SIZES[preset] }, slotOverrides: {}, selectedSlotIds: [] }),
  setBackground: (bg) => set((s) => {
    const patch: Partial<TrailSnapStore> = { background: { ...s.background, ...bg } }
    return { ...patch, ...pushNextSnapshot(s, patch) }
  }),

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
  authGateOpen: false,
  upgradeModalOpen: false,
  upgradeModalFeature: null,
  canvasZoom: 0.5,
  removeWatermark: false,
  flyoutPanel: null,
  flyoutHotzone: false,
  setSelectedWidget: (id) => set({ selectedWidgetId: id }),
  setExportDrawerOpen: (open) => set({ exportDrawerOpen: open }),
  setAuthGateOpen: (open) => set({ authGateOpen: open }),
  setUpgradeModal: (open, feature = null) =>
    set({
      upgradeModalOpen: open,
      upgradeModalFeature: open ? feature : null,
    }),
  setCanvasZoom: (zoom) => set({ canvasZoom: zoom }),
  setRemoveWatermark: (v) => set({ removeWatermark: v }),
  setFlyoutPanel: (panel) => set({ flyoutPanel: panel }),
  setFlyoutHotzone: (on) => set({ flyoutHotzone: on }),

  // Map instance
  mapInstance: null,
  setMapInstance: (map) => set({ mapInstance: map }),

  // ---------- v2 slice ----------
  templateId: DEFAULT_TEMPLATE_ID,
  slotAssignments: seedAssignments(DEFAULT_TEMPLATE_ID),
  stylePresetId: DEFAULT_PRESET_ID,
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
        ...pushNextSnapshot(s, {
          templateId: id,
          slotAssignments: next,
          detachedAssignments: [...revived, ...detached],
          slotOverrides: {},
          selectedSlotIds: [],
        }),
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
      const patch: Partial<TrailSnapStore> = { slotAssignments: next }
      return { ...patch, ...pushNextSnapshot(s, patch) }
    }),

  setStylePreset: (id) =>
    set((s) => {
      const p = STYLE_PRESETS[id]
      const preset = resolveStylePreset(p, s.uploadMode)
      // In photo mode: preserve the user's background content (imageUrl / gradient colors / type)
      // but apply the preset's photo-tuned adjustments and vignette.
      // In map mode: fully replace background with preset's.
      const newBackground = s.editorMode === 'photo'
        ? {
            ...s.background,
            adjustments: { ...preset.background.adjustments },
            vignette: preset.background.vignette ?? 0,
          }
        : { ...preset.background }
      const nextTemplateId = s.uploadMode === 'single' ? (p.layoutHint ?? s.templateId) : s.templateId
      const hintedLayoutTemplate = s.uploadMode === 'multi' ? (p.multiLayoutHint ?? s.layoutTemplate) : s.layoutTemplate
      const nextLayoutTemplate = s.uploadMode === 'multi'
        ? coerceMultiTemplateForEditorMode(hintedLayoutTemplate, s.editorMode)
        : s.layoutTemplate
      const nextSlotAssignments = s.uploadMode === 'single' ? seedAssignments(nextTemplateId) : s.slotAssignments
      const nextMultiSlotAssignments =
        s.uploadMode === 'multi' ? seedMultiAssignments(nextLayoutTemplate) : s.multiSlotAssignments
      const nextTrailColorMode = s.uploadMode === 'multi'
        ? (preset.trailColorMode ?? 'uniform')
        : s.trailColorMode
      return {
        stylePresetId: id,
        mapStyle: preset.mapStyle,
        trailStyle: { ...preset.trail },
        background: newBackground,
        fontColor: preset.fontColor,
        templateId: nextTemplateId,
        slotAssignments: nextSlotAssignments,
        detachedAssignments: s.uploadMode === 'single' ? [] : s.detachedAssignments,
        layoutTemplate: nextLayoutTemplate,
        multiSlotAssignments: nextMultiSlotAssignments,
        trailColorMode: nextTrailColorMode,
        slotOverrides: {},
        hiddenSlotIds: [],
        selectedSlotIds: [],
        ...pushNextSnapshot(s, {
          stylePresetId: id,
          mapStyle: preset.mapStyle,
          trailStyle: { ...preset.trail },
          background: newBackground,
          fontColor: preset.fontColor,
          templateId: nextTemplateId,
          slotAssignments: nextSlotAssignments,
          detachedAssignments: s.uploadMode === 'single' ? [] : s.detachedAssignments,
          slotOverrides: {},
          hiddenSlotIds: [],
          selectedSlotIds: [],
        }),
      }
    }),

  setAdvancedMode: (on) =>
    set((s) => {
      if (on) return { advancedMode: true }
      const patch: Partial<TrailSnapStore> = {
        advancedMode: false,
        slotOverrides: {},
        hiddenSlotIds: [],
        selectedSlotIds: [],
      }
      return { ...patch, ...pushNextSnapshot(s, patch) }
    }),

  setSlotOverride: (slotId, pos) =>
    set((s) => {
      const patch: Partial<TrailSnapStore> = {
        slotOverrides: {
        ...s.slotOverrides,
        [slotId]: { ...s.slotOverrides[slotId], ...pos },
        },
      }
      return { ...patch, ...pushNextSnapshot(s, patch) }
    }),

  clearSlotOverrides: () => set((s) => {
    const patch: Partial<TrailSnapStore> = { slotOverrides: {} }
    return { ...patch, ...pushNextSnapshot(s, patch) }
  }),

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
  showActivityMeta: true,
  setShowActivityMeta: (on) => set({ showActivityMeta: on }),

  // Hidden slots
  hiddenSlotIds: [],
  hideSlot: (id) => set((s) => {
    const patch: Partial<TrailSnapStore> = {
      hiddenSlotIds: [...s.hiddenSlotIds.filter((x) => x !== id), id],
    }
    return { ...patch, ...pushNextSnapshot(s, patch) }
  }),
  restoreSlots: () => set((s) => {
    const patch: Partial<TrailSnapStore> = { hiddenSlotIds: [] }
    return { ...patch, ...pushNextSnapshot(s, patch) }
  }),

  // Custom canvas dimensions
  setCustomCanvasDimensions: (width, height) =>
    set((s) => ({ canvasSize: { ...s.canvasSize, width, height } })),

  // Editor mode
  editorMode: 'map',
  setEditorMode: (mode) =>
    set((s) => {
      const nextLayoutTemplate = s.uploadMode === 'multi'
        ? coerceMultiTemplateForEditorMode(s.layoutTemplate, mode)
        : s.layoutTemplate
      const nextMultiSlotAssignments =
        nextLayoutTemplate !== s.layoutTemplate ? seedMultiAssignments(nextLayoutTemplate) : s.multiSlotAssignments
      // Switching to map mode resets background to the current preset's default
      // (clears any photo the user uploaded in photo mode)
      if (mode === 'map' && s.editorMode !== 'map') {
        const preset = resolveStylePreset(STYLE_PRESETS[s.stylePresetId], s.uploadMode)
        return {
          editorMode: mode,
          background: { ...preset.background },
          layoutTemplate: nextLayoutTemplate,
          multiSlotAssignments: nextMultiSlotAssignments,
          slotOverrides: nextLayoutTemplate !== s.layoutTemplate ? {} : s.slotOverrides,
        }
      }
      return {
        editorMode: mode,
        layoutTemplate: nextLayoutTemplate,
        multiSlotAssignments: nextMultiSlotAssignments,
        slotOverrides: nextLayoutTemplate !== s.layoutTemplate ? {} : s.slotOverrides,
      }
    }),

  // Sport type
  sportType: 'cycling',
  sportTypeExplicit: false,
  setSportType: (type) => set({ sportType: type, sportTypeExplicit: true }),

  // Map opacity
  mapOpacity: 1,
  setMapOpacity: (opacity) => set({ mapOpacity: opacity }),

  // Map labels visibility
  mapLabels: false,
  setMapLabels: (on) => set({ mapLabels: on }),

  // Path elements
  kmMarkers: false,
  setKmMarkers: (on) => set({ kmMarkers: on }),
  gradientEncoding: 'none',
  setGradientEncoding: (encoding) => set({ gradientEncoding: encoding }),

  // Undo / redo
  ...createHistoryState(),
  _history: [INITIAL_SNAPSHOT],
  _historyIndex: 0,
  canUndo: false,
  canRedo: false,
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
  selectedActivityId: null,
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
      selectedActivityId: null,
      layoutTemplate: 'unified_canvas',
      trailColorMode: 'uniform',
      splitPanelAuto: false,
      multiSlotAssignments: seedMultiAssignments('unified_canvas'),
    })
  },
  setActivitySetPreserveDesign: (records) => {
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
      selectedActivityId: null,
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
        selectedActivityId: s.selectedActivityId && merged.some((r) => r.id === s.selectedActivityId)
          ? s.selectedActivityId
          : null,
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
  removeActivity: (id) =>
    set((s) => {
      if (!s.activitySet) return {}
      const activities = s.activitySet.activities.filter((a) => a.id !== id)
      if (activities.length === 0) {
        return {
          activitySet: null,
          selectedActivityId: null,
          splitPanelAuto: false,
          parseProgress: null,
          multiMapInstances: {},
        }
      }
      const activeIds = s.activitySet.activeIds.filter((x) => x !== id)
      const aggregates = computeAggregates(activities, activeIds)
      return {
        activitySet: { ...s.activitySet, activities, activeIds, aggregates },
        selectedActivityId: s.selectedActivityId === id ? null : s.selectedActivityId,
      }
    }),
  setSelectedActivityId: (id) => set({ selectedActivityId: id }),
  setActiveIds: (ids) =>
    set((s) => {
      if (!s.activitySet) return {}
      const aggregates = computeAggregates(s.activitySet.activities, ids)
      return { activitySet: { ...s.activitySet, activeIds: ids, aggregates } }
    }),
  clearActivitySet: () =>
    set({
      activitySet: null,
      selectedActivityId: null,
      splitPanelAuto: false,
      parseProgress: null,
      multiMapInstances: {},
    }),

  layoutTemplate: 'unified_canvas',
  setLayoutTemplate: (t) =>
    set((s) => {
      const nextLayoutTemplate = coerceMultiTemplateForEditorMode(t, s.editorMode)
      return {
        layoutTemplate: nextLayoutTemplate,
        multiSlotAssignments: seedMultiAssignments(nextLayoutTemplate),
        slotOverrides: {},
        hiddenSlotIds: [],
        selectedSlotIds: [],
        splitPanelAuto: nextLayoutTemplate === 'unified_canvas' ? s.splitPanelAuto : false,
      }
    }),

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
