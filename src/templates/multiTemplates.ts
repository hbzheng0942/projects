import type { CanvasPreset } from '../types/canvas'
import type { Slot, TemplateLayout } from './types'
import type { MultiLayoutTemplate } from '../types/activitySet'
import type { MultiWidgetType } from '../lib/multiWidgetValue'

/**
 * Multi-activity templates. `unified_canvas`, `map_dominant`, `split_magazine`
 * and `stats_hero` use the static slotted layout. `grid_atlas` and
 * `timeline_ribbon` are dynamic — the layouts here only describe their header
 * regions; per-activity thumbnails are painted by their canvas components.
 */

function slot(
  id: string,
  role: Slot['role'],
  x: number,
  y: number,
  w: number,
  h: number,
  extra: Partial<Slot> = {},
): Slot {
  return {
    id,
    role,
    rect: { x, y, w, h },
    textAlign: 'center',
    ...extra,
  }
}

// ─── Unified Canvas ─────────────────────────────────────────────────────────
// Single map/photo hero + 1 big aggregate + 3 tertiary stats.
const unifiedCanvasLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0.04, 0.06, 0.92, 0.54),
      slot('hero', 'hero', 0.04, 0.64, 0.92, 0.14),
      slot('tert-1', 'tertiary', 0.04, 0.82, 0.30, 0.10),
      slot('tert-2', 'tertiary', 0.35, 0.82, 0.30, 0.10),
      slot('tert-3', 'tertiary', 0.66, 0.82, 0.30, 0.10),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0.04, 0.05, 0.92, 0.55),
      slot('hero', 'hero', 0.04, 0.63, 0.92, 0.13),
      slot('tert-1', 'tertiary', 0.04, 0.80, 0.30, 0.10),
      slot('tert-2', 'tertiary', 0.35, 0.80, 0.30, 0.10),
      slot('tert-3', 'tertiary', 0.66, 0.80, 0.30, 0.10),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0.04, 0.04, 0.92, 0.52),
      slot('hero', 'hero', 0.04, 0.58, 0.92, 0.14),
      slot('tert-1', 'tertiary', 0.04, 0.74, 0.30, 0.10),
      slot('tert-2', 'tertiary', 0.35, 0.74, 0.30, 0.10),
      slot('tert-3', 'tertiary', 0.66, 0.74, 0.30, 0.10),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0.04, 0.06, 0.46, 0.82),
      slot('hero', 'hero', 0.52, 0.06, 0.44, 0.18, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.74, 0.42, 0.22, 0.14, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.52, 0.58, 0.44, 0.14, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.52, 0.74, 0.44, 0.14, { textAlign: 'left' }),
    ],
  },
}

// ─── Grid Atlas ─────────────────────────────────────────────────────────────
// Dynamic grid body — this layout describes only the fixed header.
const gridAtlasLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.04, 0.03, 0.92, 0.10),
      slot('sec-1', 'secondary', 0.04, 0.13, 0.92, 0.06),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.04, 0.03, 0.92, 0.09),
      slot('sec-1', 'secondary', 0.04, 0.12, 0.92, 0.05),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.04, 0.03, 0.92, 0.07),
      slot('sec-1', 'secondary', 0.04, 0.10, 0.92, 0.04),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.04, 0.05, 0.92, 0.12),
      slot('sec-1', 'secondary', 0.04, 0.17, 0.92, 0.06),
    ],
  },
}

// ─── Timeline Ribbon ────────────────────────────────────────────────────────
// Header + dynamic horizontal strip + cumulative chart below.
const timelineRibbonLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.04, 0.04, 0.92, 0.10, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.14, 0.46, 0.06, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.50, 0.14, 0.46, 0.06, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.04, 0.04, 0.92, 0.09, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.13, 0.46, 0.05, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.50, 0.13, 0.46, 0.05, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.04, 0.04, 0.92, 0.08, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.12, 0.92, 0.05, { textAlign: 'left' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.04, 0.06, 0.60, 0.18, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.66, 0.08, 0.30, 0.08, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.66, 0.16, 0.30, 0.08, { textAlign: 'right' }),
    ],
  },
}

// ─── Map Dominant ───────────────────────────────────────────────────────────
// Edge-to-edge hero map (90%+ of canvas). Stats live as a thin translucent
// strip at the bottom, plus a compact hero readout floating top-left.
const mapDominantLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('hero', 'hero', 0.04, 0.04, 0.55, 0.11, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.04, 0.88, 0.30, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.35, 0.88, 0.30, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.88, 0.30, 0.08, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('hero', 'hero', 0.04, 0.03, 0.55, 0.09, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.04, 0.90, 0.30, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.35, 0.90, 0.30, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.90, 0.30, 0.07, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('hero', 'hero', 0.04, 0.03, 0.55, 0.08, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.04, 0.92, 0.30, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.35, 0.92, 0.30, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.92, 0.30, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('hero', 'hero', 0.03, 0.05, 0.40, 0.14, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.03, 0.86, 0.30, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.35, 0.86, 0.30, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.67, 0.86, 0.30, 0.10, { textAlign: 'right' }),
    ],
  },
}

// ─── Split Magazine ─────────────────────────────────────────────────────────
// Editorial: map occupies one half, bold typography + 3 stacked stats the other.
// Portrait canvases split horizontally (map top / stats bottom); landscape
// splits vertically (map left / stats right).
const splitMagazineLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 0.52, 1),
      slot('hero', 'hero', 0.56, 0.08, 0.40, 0.20, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.56, 0.34, 0.40, 0.08, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.56, 0.48, 0.40, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.56, 0.62, 0.40, 0.10, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.56, 0.76, 0.40, 0.10, { textAlign: 'left' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.56),
      slot('hero', 'hero', 0.04, 0.60, 0.92, 0.12, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.74, 0.92, 0.06, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.04, 0.84, 0.30, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.35, 0.84, 0.30, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.84, 0.30, 0.10, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.55),
      slot('hero', 'hero', 0.04, 0.58, 0.92, 0.10, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.70, 0.92, 0.05, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.04, 0.78, 0.92, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.04, 0.85, 0.92, 0.06, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.04, 0.92, 0.92, 0.06, { textAlign: 'left' }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 0.52, 1),
      slot('hero', 'hero', 0.56, 0.08, 0.40, 0.22, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.56, 0.34, 0.40, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.56, 0.50, 0.40, 0.12, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.56, 0.64, 0.40, 0.12, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.56, 0.78, 0.40, 0.12, { textAlign: 'left' }),
    ],
  },
}

// ─── Stats Hero ─────────────────────────────────────────────────────────────
// Numbers dominate. Huge hero stat occupies the top half; supporting tertiary
// stats fill a three-column band. A compact reference map lives in the corner.
const statsHeroLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.04, 0.08, 0.92, 0.30, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.40, 0.92, 0.09, { textAlign: 'left' }),
      slot('map', 'map', 0.62, 0.54, 0.34, 0.34),
      slot('tert-1', 'tertiary', 0.04, 0.58, 0.54, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.04, 0.70, 0.54, 0.10, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.04, 0.82, 0.54, 0.10, { textAlign: 'left' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.04, 0.06, 0.92, 0.26, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.34, 0.92, 0.08, { textAlign: 'left' }),
      slot('map', 'map', 0.62, 0.46, 0.34, 0.30),
      slot('tert-1', 'tertiary', 0.04, 0.50, 0.54, 0.09, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.04, 0.61, 0.54, 0.09, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.04, 0.72, 0.54, 0.09, { textAlign: 'left' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.04, 0.05, 0.92, 0.20, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.27, 0.92, 0.07, { textAlign: 'left' }),
      slot('map', 'map', 0.04, 0.36, 0.92, 0.28),
      slot('tert-1', 'tertiary', 0.04, 0.68, 0.92, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.04, 0.78, 0.92, 0.08, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.04, 0.88, 0.92, 0.08, { textAlign: 'left' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.04, 0.08, 0.56, 0.44, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.04, 0.56, 0.56, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.62, 0.08, 0.34, 0.84),
      slot('tert-1', 'tertiary', 0.04, 0.72, 0.18, 0.20, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.23, 0.72, 0.18, 0.20, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.42, 0.72, 0.18, 0.20, { textAlign: 'right' }),
    ],
  },
}

export interface MultiTemplate {
  id: MultiLayoutTemplate
  name: string
  description: string
  layouts: Record<CanvasPreset, TemplateLayout>
  defaults: Record<string, MultiWidgetType>
  /** Presets where this template should be disabled in the selector. */
  disabledPresets?: CanvasPreset[]
}

export const MULTI_TEMPLATES: Record<MultiLayoutTemplate, MultiTemplate> = {
  unified_canvas: {
    id: 'unified_canvas',
    name: 'Unified Canvas',
    description: 'All trails on one hero map with aggregate stats.',
    layouts: unifiedCanvasLayouts,
    defaults: {
      hero: 'totalDistance',
      'tert-1': 'totalTime',
      'tert-2': 'totalElevGain',
      'tert-3': 'mostActiveMonth',
    },
  },
  map_dominant: {
    id: 'map_dominant',
    name: 'Map Dominant',
    description: 'Edge-to-edge map with floating stat readouts.',
    layouts: mapDominantLayouts,
    defaults: {
      hero: 'totalDistance',
      'tert-1': 'totalTime',
      'tert-2': 'totalElevGain',
      'tert-3': 'mostActiveMonth',
    },
  },
  split_magazine: {
    id: 'split_magazine',
    name: 'Split Magazine',
    description: 'Editorial split — map one side, typography the other.',
    layouts: splitMagazineLayouts,
    defaults: {
      hero: 'totalDistance',
      'sec-1': 'totalTime',
      'tert-1': 'totalTime',
      'tert-2': 'totalElevGain',
      'tert-3': 'mostActiveMonth',
    },
  },
  stats_hero: {
    id: 'stats_hero',
    name: 'Stats Hero',
    description: 'Numbers lead — map plays a supporting role.',
    layouts: statsHeroLayouts,
    defaults: {
      hero: 'totalDistance',
      'sec-1': 'dateRange',
      'tert-1': 'activityCount',
      'tert-2': 'totalElevGain',
      'tert-3': 'totalTime',
    },
  },
  grid_atlas: {
    id: 'grid_atlas',
    name: 'Grid Atlas',
    description: 'A mini-map per activity arranged in a grid.',
    layouts: gridAtlasLayouts,
    defaults: {
      hero: 'totalDistance',
      'sec-1': 'activityCount',
    },
  },
  timeline_ribbon: {
    id: 'timeline_ribbon',
    name: 'Timeline Ribbon',
    description: 'Chronological strip with thumbnails and cumulative chart.',
    layouts: timelineRibbonLayouts,
    defaults: {
      hero: 'dateRange',
      'sec-1': 'totalDistance',
      'sec-2': 'activityCount',
    },
    disabledPresets: ['9:16'],
  },
}
