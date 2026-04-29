import type { Template, TemplateLayout, Slot, TemplateId } from './types'
import type { CanvasPreset, WidgetType } from '../types/canvas'

/*
 * All slot rects are normalized (0..1) against the canvas. Each template
 * hand-tunes a layout per CanvasPreset so switching ratios re-flows rather
 * than scales. No bleed margins — map and edge slots are flush to the canvas.
 *
 * Conventions:
 *   - The map slot always has id = 'map'.
 *   - Metric slot ids are 'hero', 'sec-1'..'sec-4', 'tert-1'..'tert-3'.
 *   - Default metric assignments in `defaults` pick sensible first-time values.
 */

// ── Shared helpers ──────────────────────────────────────────────────────────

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

// ─────────────────────────────────────────────────────────────────────────────
// 1. HERO STAT — map top, 1 giant metric, 3 tertiary row
// ─────────────────────────────────────────────────────────────────────────────

const heroStatLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.70),
      slot('hero', 'hero', 0, 0.72, 1, 0.14),
      slot('tert-1', 'tertiary', 0, 0.83, 0.333, 0.10),
      slot('tert-2', 'tertiary', 0.333, 0.85, 0.334, 0.10),
      slot('tert-3', 'tertiary', 0.667, 0.85, 0.333, 0.10),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.78),
      slot('hero', 'hero', 0, 0.78, 1, 0.13),
      slot('tert-1', 'tertiary', 0, 0.87, 0.333, 0.10),
      slot('tert-2', 'tertiary', 0.333, 0.87, 0.334, 0.10),
      slot('tert-3', 'tertiary', 0.667, 0.87, 0.333, 0.10),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.75),
      slot('hero', 'hero', 0, 0.75, 1, 0.14),
      slot('tert-1', 'tertiary', 0, 0.85, 0.333, 0.10),
      slot('tert-2', 'tertiary', 0.333, 0.85, 0.334, 0.10),
      slot('tert-3', 'tertiary', 0.667, 0.85, 0.333, 0.10),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 0.85, 1),
      slot('hero', 'hero', 0.86, 0.06, 0.48, 0.18, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.86, 0.42, 0.24, 0.14, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.86, 0.58, 0.48, 0.14, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.86, 0.74, 0.48, 0.14, { textAlign: 'left' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. MAP DOMINANT — full-bleed map, 4 metrics in a bottom glass bar
// ─────────────────────────────────────────────────────────────────────────────

const mapDominantLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('sec-1', 'secondary', 0.04, 0.82, 0.22, 0.12),
      slot('sec-2', 'secondary', 0.27, 0.82, 0.22, 0.12),
      slot('sec-3', 'secondary', 0.51, 0.82, 0.22, 0.12),
      slot('sec-4', 'secondary', 0.74, 0.82, 0.22, 0.12),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('sec-1', 'secondary', 0.04, 0.84, 0.22, 0.10),
      slot('sec-2', 'secondary', 0.27, 0.84, 0.22, 0.10),
      slot('sec-3', 'secondary', 0.51, 0.84, 0.22, 0.10),
      slot('sec-4', 'secondary', 0.74, 0.84, 0.22, 0.10),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('sec-1', 'secondary', 0.04, 0.83, 0.44, 0.10),
      slot('sec-2', 'secondary', 0.52, 0.83, 0.44, 0.10),
      slot('sec-3', 'secondary', 0.04, 0.89, 0.44, 0.10),
      slot('sec-4', 'secondary', 0.52, 0.89, 0.44, 0.10),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('sec-1', 'secondary', 0.04, 0.85, 0.22, 0.14),
      slot('sec-2', 'secondary', 0.27, 0.85, 0.22, 0.14),
      slot('sec-3', 'secondary', 0.51, 0.85, 0.22, 0.14),
      slot('sec-4', 'secondary', 0.74, 0.85, 0.22, 0.14),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. STORY VERTICAL — title band → map → metric column (best on 9:16)
// ─────────────────────────────────────────────────────────────────────────────

const storyVerticalLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.52),
      slot('hero', 'hero', 0, 0.55, 1, 0.14),
      slot('sec-1', 'secondary', 0, 0.7, 1, 0.08),
      slot('sec-2', 'secondary', 0, 0.79, 1, 0.08),
      slot('sec-3', 'secondary', 0, 0.88, 1, 0.06),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.52),
      slot('hero', 'hero', 0, 0.55, 1, 0.12),
      slot('sec-1', 'secondary', 0, 0.68, 1, 0.08),
      slot('sec-2', 'secondary', 0, 0.76, 1, 0.08),
      slot('sec-3', 'secondary', 0, 0.84, 1, 0.08),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.66),
      slot('hero', 'hero', 0, 0.68, 1, 0.12),
      slot('sec-1', 'secondary', 0, 0.78, 1, 0.08),
      slot('sec-2', 'secondary', 0, 0.83, 1, 0.08),
      slot('sec-3', 'secondary', 0, 0.88, 1, 0.08),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 0.8, 1),
      slot('hero', 'hero', 0.82, 0.15, 0.18, 0.18, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.82, 0.37, 0.18, 0.14, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.82, 0.51, 0.18, 0.14, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.82, 0.65, 0.18, 0.14, { textAlign: 'left' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. MINIMAL — airy, map centered, single hero line
// ─────────────────────────────────────────────────────────────────────────────

const minimalLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.72),
      slot('hero', 'hero', 0, 0.78, 1, 0.12),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.72),
      slot('hero', 'hero', 0, 0.76, 1, 0.14),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.75),
      slot('hero', 'hero', 0, 0.8, 1, 0.12),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 0.75, 1),
      slot('hero', 'hero', 0.77, 0.06, 0.48, 0.18, { textAlign: 'left' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. DATA DENSE — map 45%, 2×3 metric grid below
// ─────────────────────────────────────────────────────────────────────────────

const dataDenseLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.55),
      slot('hero', 'hero', 0, 0.60, 1, 0.12),
      slot('sec-1', 'secondary', 0, 0.74, 0.333, 0.12),
      slot('sec-2', 'secondary', 0.333, 0.74, 0.334, 0.12),
      slot('sec-3', 'secondary', 0.667, 0.74, 0.333, 0.12),
      slot('tert-1', 'tertiary', 0, 0.84, 0.333, 0.12),
      slot('tert-2', 'tertiary', 0.333, 0.84, 0.334, 0.12),
      slot('tert-3', 'tertiary', 0.667, 0.84, 0.333, 0.12),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.65),
      slot('hero', 'hero', 0, 0.69, 1, 0.10),
      slot('sec-1', 'secondary', 0, 0.78, 0.333, 0.10),
      slot('sec-2', 'secondary', 0.333, 0.78, 0.334, 0.10),
      slot('sec-3', 'secondary', 0.667, 0.78, 0.333, 0.10),
      slot('tert-1', 'tertiary', 0, 0.86, 0.333, 0.10),
      slot('tert-2', 'tertiary', 0.333, 0.86, 0.334, 0.10),
      slot('tert-3', 'tertiary', 0.667, 0.86, 0.333, 0.10),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 1, 0.7),
      slot('hero', 'hero', 0, 0.72, 1, 0.10),
      slot('sec-1', 'secondary', 0, 0.8, 0.333, 0.10),
      slot('sec-2', 'secondary', 0.333, 0.8, 0.334, 0.10),
      slot('sec-3', 'secondary', 0.667, 0.8, 0.333, 0.10),
      slot('tert-1', 'tertiary', 0, 0.86, 0.333, 0.10),
      slot('tert-2', 'tertiary', 0.333, 0.86, 0.334, 0.10),
      slot('tert-3', 'tertiary', 0.667, 0.86, 0.333, 0.10),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 0.7, 1),
      slot('hero', 'hero', 0.72, 0.15, 0.28, 0.18, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.72, 0.37, 0.28, 0.14, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.83, 0.37, 0.2, 0.14, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.72, 0.51, 0.28, 0.14, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.83, 0.51, 0.24, 0.14, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.72, 0.65, 0.28, 0.14, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.83, 0.65, 0.2, 0.14, { textAlign: 'left' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. MAGAZINE — asymmetric split, map left 60%, hero + metric column right
// ─────────────────────────────────────────────────────────────────────────────

const magazineLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 0.60, 1),
      slot('hero', 'hero', 0.62, 0.06, 0.38, 0.22, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.62, 0.32, 0.38, 0.12, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.62, 0.46, 0.38, 0.12, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.62, 0.66, 0.38, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.62, 0.76, 0.38, 0.08, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.62, 0.86, 0.38, 0.08, { textAlign: 'left' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 0.60, 1),
      slot('hero', 'hero', 0.62, 0.06, 0.38, 0.20, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.62, 0.30, 0.38, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.62, 0.42, 0.38, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.62, 0.60, 0.38, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.62, 0.70, 0.38, 0.08, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.62, 0.80, 0.38, 0.08, { textAlign: 'left' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 0.70, 1),
      slot('hero', 'hero', 0.72, 0.06, 0.28, 0.12, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.72, 0.30, 0.28, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.72, 0.42, 0.28, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.72, 0.60, 0.28, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.72, 0.70, 0.28, 0.08, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.72, 0.80, 0.28, 0.08, { textAlign: 'left' }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 0.80, 1),
      slot('hero', 'hero', 0.82, 0.06, 0.18, 0.18, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.82, 0.28, 0.18, 0.13, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.82, 0.43, 0.18, 0.13, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.82, 0.58, 0.18, 0.13, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.82, 0.73, 0.18, 0.13, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.82, 0.88, 0.18, 0.09, { textAlign: 'left' }),
    ],
  },
}

// ── Templates ───────────────────────────────────────────────────────────────

export const TEMPLATES: Record<TemplateId, Template> = {
  'hero-stat': {
    id: 'hero-stat',
    name: 'Hero Stat',
    description: 'One giant number, map above, three supporting stats',
    layouts: heroStatLayouts,
    slotCaps: { hero: 1, secondary: 0, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'tert-1': 'time',
      'tert-2': 'avgSpeed',
      'tert-3': 'elevation',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.98 },
      '16:9': { x: 0.95, y: 0.98 },
    },
  },
  'map-dominant': {
    id: 'map-dominant',
    name: 'Map Dominant',
    description: 'Full-bleed map, metrics in a glass strip',
    layouts: mapDominantLayouts,
    slotCaps: { hero: 0, secondary: 4, tertiary: 0 },
    defaults: {
      'sec-1': 'distance',
      'sec-2': 'time',
      'sec-3': 'avgSpeed',
      'sec-4': 'elevation',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.98 },
      '16:9': { x: 0.5, y: 0.98 },
    },
  },
  'story-vertical': {
    id: 'story-vertical',
    name: 'Story Vertical',
    description: 'Map, hero line, stacked stats — ideal for stories',
    layouts: storyVerticalLayouts,
    slotCaps: { hero: 1, secondary: 3, tertiary: 0 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'sec-3': 'elevation',
    },
    watermarkPositions: {
      '1:1': { x: 0.85, y: 0.97 },
      '3:4': { x: 0.85, y: 0.98 },
      '9:16': { x: 0.85, y: 0.98 },
      '16:9': { x: 0.95, y: 0.98 },
    },
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    description: 'Airy, centered map, one line of data',
    layouts: minimalLayouts,
    slotCaps: { hero: 1, secondary: 0, tertiary: 0 },
    defaults: {
      hero: 'distance',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.98 },
      '16:9': { x: 0.95, y: 0.98 },
    },
  },
  'data-dense': {
    id: 'data-dense',
    name: 'Data Dense',
    description: 'Seven metrics at a glance',
    layouts: dataDenseLayouts,
    slotCaps: { hero: 1, secondary: 3, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'sec-3': 'speed',
      'tert-1': 'elevation',
      'tert-2': 'heartRate',
      'tert-3': 'calories',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.98 },
      '16:9': { x: 0.95, y: 0.98 },
    },
  },
  magazine: {
    id: 'magazine',
    name: 'Magazine',
    description: 'Editorial split with an oversized hero',
    layouts: magazineLayouts,
    slotCaps: { hero: 1, secondary: 2, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'tert-1': 'elevation',
      'tert-2': 'heartRate',
      'tert-3': 'speed',
    },
    watermarkPositions: {
      '1:1': { x: 0.91, y: 0.97 },
      '3:4': { x: 0.91, y: 0.98 },
      '9:16': { x: 0.91, y: 0.98 },
      '16:9': { x: 0.95, y: 0.98 },
    },
  },
}

export const TEMPLATE_ORDER: TemplateId[] = [
  'hero-stat',
  'map-dominant',
  'story-vertical',
  'minimal',
  'data-dense',
  'magazine',
]
export const WIDGET_LABELS: Record<WidgetType, string> = {
  distance: 'Distance',
  time: 'Moving Time',
  avgSpeed: 'Avg Speed',
  speed: 'Max Speed',
  elevation: 'Elev Gain',
  heartRate: 'Heart Rate',
  calories: 'Calories',
}
