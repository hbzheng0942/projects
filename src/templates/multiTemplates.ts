import type { CanvasPreset } from '../types/canvas'
import type { EditorMode } from '../types/canvas'
import type { Slot, TemplateLayout } from './types'
import type { MultiLayoutTemplate } from '../types/activitySet'
import type { MultiWidgetType } from '../lib/multiWidgetValue'

/**
 * Multi-activity templates. Most templates use the static slotted layout.
 * `grid_atlas` and `timeline_ribbon` are dynamic — the layouts here only
 * describe their header regions; per-activity thumbnails are painted by their
 * canvas components.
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

// ─── Cinematic Band ─────────────────────────────────────────────────────────
const cinematicBandLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.06, 0.06, 0.88, 0.10, { textAlign: 'left', fontScale: 0.95 }),
      slot('map', 'map', 0.08, 0.24, 0.84, 0.40),
      slot('sec-1', 'secondary', 0.08, 0.70, 0.40, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.52, 0.70, 0.40, 0.08, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.08, 0.84, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.84, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.84, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.06, 0.05, 0.88, 0.09, { textAlign: 'left', fontScale: 0.92 }),
      slot('map', 'map', 0.08, 0.20, 0.84, 0.38),
      slot('sec-1', 'secondary', 0.08, 0.64, 0.40, 0.07, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.52, 0.64, 0.40, 0.07, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.08, 0.78, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.78, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.78, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.08, 0.05, 0.84, 0.07, { textAlign: 'left', fontScale: 0.90 }),
      slot('map', 'map', 0.08, 0.18, 0.84, 0.28),
      slot('sec-1', 'secondary', 0.08, 0.54, 0.84, 0.06, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.08, 0.62, 0.84, 0.06, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.76, 0.24, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.76, 0.24, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.76, 0.24, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.06, 0.08, 0.88, 0.10, { textAlign: 'left', fontScale: 0.92 }),
      slot('map', 'map', 0.10, 0.28, 0.80, 0.26),
      slot('sec-1', 'secondary', 0.10, 0.66, 0.32, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.58, 0.66, 0.32, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.10, 0.82, 0.22, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.82, 0.22, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.82, 0.22, 0.08, { textAlign: 'right' }),
    ],
  },
}

// ─── Atlas Wall ─────────────────────────────────────────────────────────────
const atlasWallLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.06, 0.08, 0.22, 0.28, { textAlign: 'left', fontScale: 0.90 }),
      slot('sec-1', 'secondary', 0.06, 0.42, 0.22, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.06, 0.56, 0.22, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.34, 0.08, 0.58, 0.42),
      slot('tert-1', 'tertiary', 0.34, 0.60, 0.18, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.56, 0.60, 0.18, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.78, 0.60, 0.14, 0.10, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.06, 0.08, 0.22, 0.26, { textAlign: 'left', fontScale: 0.88 }),
      slot('sec-1', 'secondary', 0.06, 0.38, 0.22, 0.09, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.06, 0.50, 0.22, 0.09, { textAlign: 'left' }),
      slot('map', 'map', 0.34, 0.08, 0.58, 0.38),
      slot('tert-1', 'tertiary', 0.34, 0.56, 0.18, 0.09, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.56, 0.56, 0.18, 0.09, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.78, 0.56, 0.14, 0.09, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.08, 0.06, 0.84, 0.08, { textAlign: 'left', fontScale: 0.88 }),
      slot('map', 'map', 0.08, 0.18, 0.84, 0.24),
      slot('sec-1', 'secondary', 0.08, 0.50, 0.40, 0.06, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.52, 0.50, 0.40, 0.06, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.08, 0.62, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.62, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.62, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.06, 0.12, 0.16, 0.32, { textAlign: 'left', fontScale: 0.88 }),
      slot('sec-1', 'secondary', 0.06, 0.50, 0.16, 0.12, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.06, 0.66, 0.16, 0.12, { textAlign: 'left' }),
      slot('map', 'map', 0.30, 0.12, 0.46, 0.44),
      slot('tert-1', 'tertiary', 0.82, 0.12, 0.10, 0.18, { textAlign: 'right' }),
      slot('tert-2', 'tertiary', 0.82, 0.36, 0.10, 0.18, { textAlign: 'right' }),
      slot('tert-3', 'tertiary', 0.82, 0.60, 0.10, 0.18, { textAlign: 'right' }),
    ],
  },
}

// ─── Contour Columns ────────────────────────────────────────────────────────
const contourColumnsLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('sec-1', 'secondary', 0.08, 0.10, 0.18, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.08, 0.24, 0.18, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.39, 0.10, 0.22, 0.50),
      slot('sec-2', 'secondary', 0.74, 0.14, 0.18, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.74, 0.28, 0.18, 0.10, { textAlign: 'right' }),
      slot('hero', 'hero', 0.08, 0.72, 0.84, 0.12, { textAlign: 'center', fontScale: 0.92 }),
      slot('tert-3', 'tertiary', 0.36, 0.88, 0.28, 0.06, { textAlign: 'center' }),
    ],
  },
  '3:4': {
    slots: [
      slot('sec-1', 'secondary', 0.08, 0.10, 0.18, 0.09, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.08, 0.23, 0.18, 0.09, { textAlign: 'left' }),
      slot('map', 'map', 0.39, 0.10, 0.22, 0.46),
      slot('sec-2', 'secondary', 0.74, 0.13, 0.18, 0.09, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.74, 0.26, 0.18, 0.09, { textAlign: 'right' }),
      slot('hero', 'hero', 0.08, 0.66, 0.84, 0.10, { textAlign: 'center', fontScale: 0.90 }),
      slot('tert-3', 'tertiary', 0.36, 0.80, 0.28, 0.06, { textAlign: 'center' }),
    ],
  },
  '9:16': {
    slots: [
      slot('sec-1', 'secondary', 0.10, 0.10, 0.18, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.10, 0.22, 0.18, 0.08, { textAlign: 'left' }),
      slot('map', 'map', 0.41, 0.10, 0.18, 0.38),
      slot('sec-2', 'secondary', 0.72, 0.14, 0.18, 0.08, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.72, 0.26, 0.18, 0.08, { textAlign: 'right' }),
      slot('hero', 'hero', 0.10, 0.58, 0.80, 0.08, { textAlign: 'center', fontScale: 0.90 }),
      slot('tert-3', 'tertiary', 0.36, 0.72, 0.28, 0.05, { textAlign: 'center' }),
    ],
  },
  '16:9': {
    slots: [
      slot('sec-1', 'secondary', 0.08, 0.14, 0.16, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.08, 0.30, 0.16, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.42, 0.12, 0.16, 0.54),
      slot('sec-2', 'secondary', 0.76, 0.18, 0.16, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.76, 0.34, 0.16, 0.10, { textAlign: 'right' }),
      slot('hero', 'hero', 0.22, 0.74, 0.56, 0.10, { textAlign: 'center', fontScale: 0.92 }),
      slot('tert-3', 'tertiary', 0.42, 0.88, 0.16, 0.06, { textAlign: 'center' }),
    ],
  },
}

// ─── Signal Cards ───────────────────────────────────────────────────────────
const signalCardsLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.06, 0.08, 0.40, 0.20, { textAlign: 'left', fontScale: 1.02 }),
      slot('map', 'map', 0.58, 0.08, 0.28, 0.24),
      slot('sec-1', 'secondary', 0.06, 0.40, 0.24, 0.11, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.34, 0.40, 0.24, 0.11, { textAlign: 'center' }),
      slot('sec-3', 'secondary', 0.62, 0.40, 0.24, 0.11, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.06, 0.60, 0.24, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.34, 0.60, 0.24, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.62, 0.60, 0.24, 0.10, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.06, 0.08, 0.40, 0.18, { textAlign: 'left', fontScale: 0.98 }),
      slot('map', 'map', 0.58, 0.08, 0.28, 0.22),
      slot('sec-1', 'secondary', 0.06, 0.36, 0.24, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.34, 0.36, 0.24, 0.10, { textAlign: 'center' }),
      slot('sec-3', 'secondary', 0.62, 0.36, 0.24, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.06, 0.54, 0.24, 0.09, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.34, 0.54, 0.24, 0.09, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.62, 0.54, 0.24, 0.09, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.08, 0.08, 0.84, 0.10, { textAlign: 'left', fontScale: 0.96 }),
      slot('map', 'map', 0.18, 0.24, 0.64, 0.18),
      slot('sec-1', 'secondary', 0.08, 0.50, 0.36, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.56, 0.50, 0.36, 0.08, { textAlign: 'right' }),
      slot('sec-3', 'secondary', 0.08, 0.61, 0.84, 0.08, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.76, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.76, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.76, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.06, 0.12, 0.26, 0.18, { textAlign: 'left', fontScale: 0.96 }),
      slot('map', 'map', 0.64, 0.12, 0.22, 0.22),
      slot('sec-1', 'secondary', 0.06, 0.42, 0.18, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.28, 0.42, 0.18, 0.10, { textAlign: 'center' }),
      slot('sec-3', 'secondary', 0.50, 0.42, 0.18, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.06, 0.62, 0.18, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.28, 0.62, 0.18, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.50, 0.62, 0.18, 0.10, { textAlign: 'right' }),
    ],
  },
}

// ─── Elevation Story ────────────────────────────────────────────────────────
const elevationStoryLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.08, 0.10, 0.34, 0.20, { textAlign: 'left', fontScale: 1.04 }),
      slot('sec-1', 'secondary', 0.08, 0.34, 0.26, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.56, 0.10, 0.28, 0.42),
      slot('sec-2', 'secondary', 0.08, 0.48, 0.26, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.68, 0.24, 0.09, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.68, 0.24, 0.09, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.68, 0.16, 0.09, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.08, 0.09, 0.34, 0.18, { textAlign: 'left', fontScale: 1.00 }),
      slot('sec-1', 'secondary', 0.08, 0.30, 0.26, 0.09, { textAlign: 'left' }),
      slot('map', 'map', 0.56, 0.09, 0.28, 0.38),
      slot('sec-2', 'secondary', 0.08, 0.42, 0.26, 0.09, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.60, 0.24, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.60, 0.24, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.60, 0.16, 0.08, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.10, 0.08, 0.80, 0.10, { textAlign: 'left', fontScale: 0.98 }),
      slot('map', 'map', 0.22, 0.24, 0.56, 0.22),
      slot('sec-1', 'secondary', 0.10, 0.56, 0.80, 0.06, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.10, 0.64, 0.80, 0.06, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.10, 0.76, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.76, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.76, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.08, 0.14, 0.24, 0.18, { textAlign: 'left', fontScale: 0.98 }),
      slot('sec-1', 'secondary', 0.08, 0.38, 0.20, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.54, 0.12, 0.24, 0.46),
      slot('sec-2', 'secondary', 0.08, 0.52, 0.20, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.76, 0.18, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.36, 0.76, 0.18, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.64, 0.76, 0.14, 0.10, { textAlign: 'right' }),
    ],
  },
}

// ─── Route Radar ────────────────────────────────────────────────────────────
const routeRadarLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('sec-1', 'secondary', 0.10, 0.14, 0.22, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.68, 0.14, 0.22, 0.10, { textAlign: 'right' }),
      slot('map', 'map', 0.32, 0.26, 0.36, 0.28),
      slot('sec-3', 'secondary', 0.10, 0.60, 0.22, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.68, 0.60, 0.22, 0.10, { textAlign: 'right' }),
      slot('hero', 'hero', 0.18, 0.78, 0.64, 0.12, { textAlign: 'center', fontScale: 0.94 }),
    ],
  },
  '3:4': {
    slots: [
      slot('sec-1', 'secondary', 0.10, 0.13, 0.22, 0.09, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.68, 0.13, 0.22, 0.09, { textAlign: 'right' }),
      slot('map', 'map', 0.32, 0.24, 0.36, 0.26),
      slot('sec-3', 'secondary', 0.10, 0.56, 0.22, 0.09, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.68, 0.56, 0.22, 0.09, { textAlign: 'right' }),
      slot('hero', 'hero', 0.18, 0.72, 0.64, 0.10, { textAlign: 'center', fontScale: 0.92 }),
    ],
  },
  '9:16': {
    slots: [
      slot('sec-1', 'secondary', 0.10, 0.14, 0.30, 0.07, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.60, 0.14, 0.30, 0.07, { textAlign: 'right' }),
      slot('map', 'map', 0.28, 0.28, 0.44, 0.18),
      slot('sec-3', 'secondary', 0.10, 0.54, 0.30, 0.07, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.60, 0.54, 0.30, 0.07, { textAlign: 'right' }),
      slot('hero', 'hero', 0.16, 0.72, 0.68, 0.08, { textAlign: 'center', fontScale: 0.90 }),
    ],
  },
  '16:9': {
    slots: [
      slot('sec-1', 'secondary', 0.10, 0.18, 0.18, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.72, 0.18, 0.18, 0.10, { textAlign: 'right' }),
      slot('map', 'map', 0.36, 0.24, 0.28, 0.20),
      slot('sec-3', 'secondary', 0.10, 0.54, 0.18, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.72, 0.54, 0.18, 0.10, { textAlign: 'right' }),
      slot('hero', 'hero', 0.28, 0.74, 0.44, 0.10, { textAlign: 'center', fontScale: 0.92 }),
    ],
  },
}

// ─── Twin Panorama ──────────────────────────────────────────────────────────
const twinPanoramaLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.10, 0.08, 0.80, 0.10, { textAlign: 'center', fontScale: 0.94 }),
      slot('sec-1', 'secondary', 0.08, 0.22, 0.26, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.66, 0.22, 0.26, 0.08, { textAlign: 'right' }),
      slot('map', 'map', 0, 0.40, 1, 0.36),
      slot('tert-1', 'tertiary', 0.08, 0.82, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.82, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.82, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.10, 0.08, 0.80, 0.09, { textAlign: 'center', fontScale: 0.92 }),
      slot('sec-1', 'secondary', 0.08, 0.20, 0.26, 0.07, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.66, 0.20, 0.26, 0.07, { textAlign: 'right' }),
      slot('map', 'map', 0, 0.36, 1, 0.34),
      slot('tert-1', 'tertiary', 0.08, 0.78, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.78, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.78, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.10, 0.06, 0.80, 0.08, { textAlign: 'center', fontScale: 0.90 }),
      slot('sec-1', 'secondary', 0.10, 0.18, 0.80, 0.06, { textAlign: 'center' }),
      slot('sec-2', 'secondary', 0.10, 0.27, 0.80, 0.06, { textAlign: 'center' }),
      slot('map', 'map', 0, 0.42, 1, 0.20),
      slot('tert-1', 'tertiary', 0.10, 0.72, 0.24, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.72, 0.24, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.72, 0.24, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.12, 0.10, 0.76, 0.10, { textAlign: 'center', fontScale: 0.92 }),
      slot('sec-1', 'secondary', 0.14, 0.24, 0.22, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.64, 0.24, 0.22, 0.08, { textAlign: 'right' }),
      slot('map', 'map', 0, 0.42, 1, 0.20),
      slot('tert-1', 'tertiary', 0.14, 0.76, 0.18, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.41, 0.76, 0.18, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.76, 0.18, 0.08, { textAlign: 'right' }),
    ],
  },
}

// ─── Chrono Columns ─────────────────────────────────────────────────────────
const chronoColumnsLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.08, 0.06, 0.84, 0.10, { textAlign: 'center', fontScale: 0.92 }),
      slot('sec-1', 'secondary', 0.10, 0.22, 0.18, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.72, 0.22, 0.18, 0.10, { textAlign: 'right' }),
      slot('map', 'map', 0.40, 0.24, 0.20, 0.30),
      slot('tert-1', 'tertiary', 0.10, 0.64, 0.22, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.64, 0.22, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.64, 0.22, 0.10, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.08, 0.06, 0.84, 0.09, { textAlign: 'center', fontScale: 0.90 }),
      slot('sec-1', 'secondary', 0.10, 0.20, 0.18, 0.09, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.72, 0.20, 0.18, 0.09, { textAlign: 'right' }),
      slot('map', 'map', 0.40, 0.22, 0.20, 0.28),
      slot('tert-1', 'tertiary', 0.10, 0.58, 0.22, 0.09, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.58, 0.22, 0.09, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.58, 0.22, 0.09, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.08, 0.05, 0.84, 0.07, { textAlign: 'center', fontScale: 0.88 }),
      slot('sec-1', 'secondary', 0.08, 0.16, 0.84, 0.06, { textAlign: 'center' }),
      slot('sec-2', 'secondary', 0.08, 0.24, 0.84, 0.06, { textAlign: 'center' }),
      slot('map', 'map', 0.36, 0.34, 0.28, 0.16),
      slot('tert-1', 'tertiary', 0.10, 0.58, 0.22, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.58, 0.22, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.58, 0.22, 0.08, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.14, 0.08, 0.72, 0.10, { textAlign: 'center', fontScale: 0.90 }),
      slot('sec-1', 'secondary', 0.14, 0.22, 0.20, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.66, 0.22, 0.20, 0.08, { textAlign: 'right' }),
      slot('map', 'map', 0.41, 0.28, 0.18, 0.16),
      slot('tert-1', 'tertiary', 0.14, 0.58, 0.18, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.41, 0.58, 0.18, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.58, 0.18, 0.10, { textAlign: 'right' }),
    ],
  },
}

// ─── Summit Board ───────────────────────────────────────────────────────────
const summitBoardLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.08, 0.10, 0.46, 0.22, { textAlign: 'left', fontScale: 1.06 }),
      slot('map', 'map', 0.62, 0.10, 0.24, 0.20),
      slot('sec-1', 'secondary', 0.08, 0.38, 0.34, 0.09, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.52, 0.38, 0.34, 0.09, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.08, 0.60, 0.24, 0.09, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.60, 0.24, 0.09, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.60, 0.18, 0.09, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.08, 0.09, 0.46, 0.20, { textAlign: 'left', fontScale: 1.02 }),
      slot('map', 'map', 0.62, 0.09, 0.24, 0.18),
      slot('sec-1', 'secondary', 0.08, 0.34, 0.34, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.52, 0.34, 0.34, 0.08, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.08, 0.54, 0.24, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.54, 0.24, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.54, 0.18, 0.08, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.10, 0.08, 0.80, 0.10, { textAlign: 'center', fontScale: 0.98 }),
      slot('map', 'map', 0.22, 0.24, 0.56, 0.16),
      slot('sec-1', 'secondary', 0.10, 0.50, 0.36, 0.07, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.54, 0.50, 0.36, 0.07, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.10, 0.66, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.66, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.66, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.16, 0.12, 0.36, 0.16, { textAlign: 'center', fontScale: 1.00 }),
      slot('map', 'map', 0.62, 0.12, 0.20, 0.18),
      slot('sec-1', 'secondary', 0.16, 0.40, 0.20, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.56, 0.40, 0.20, 0.08, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.16, 0.62, 0.18, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.41, 0.62, 0.18, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.62, 0.16, 0.10, { textAlign: 'right' }),
    ],
  },
}

// ─── Ledger Focus ───────────────────────────────────────────────────────────
const ledgerFocusLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0.08, 0.08, 0.84, 0.20),
      slot('hero', 'hero', 0.08, 0.36, 0.84, 0.10, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.08, 0.52, 0.84, 0.07, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.08, 0.64, 0.84, 0.07, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.08, 0.76, 0.84, 0.07, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.88, 0.22, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.88, 0.22, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.70, 0.88, 0.22, 0.06, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0.08, 0.08, 0.84, 0.18),
      slot('hero', 'hero', 0.08, 0.33, 0.84, 0.09, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.08, 0.47, 0.84, 0.06, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.08, 0.58, 0.84, 0.06, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.08, 0.69, 0.84, 0.06, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.82, 0.22, 0.05, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.82, 0.22, 0.05, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.70, 0.82, 0.22, 0.05, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0.08, 0.08, 0.84, 0.14),
      slot('hero', 'hero', 0.08, 0.30, 0.84, 0.08, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.08, 0.42, 0.84, 0.05, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.08, 0.52, 0.84, 0.05, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.08, 0.62, 0.84, 0.05, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.76, 0.22, 0.05, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.76, 0.22, 0.05, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.70, 0.76, 0.22, 0.05, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0.08, 0.10, 0.34, 0.16),
      slot('hero', 'hero', 0.52, 0.10, 0.36, 0.10, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.52, 0.28, 0.36, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.52, 0.42, 0.36, 0.08, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.52, 0.56, 0.36, 0.08, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.78, 0.22, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.78, 0.22, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.70, 0.78, 0.22, 0.07, { textAlign: 'right' }),
    ],
  },
}

export interface MultiTemplate {
  id: MultiLayoutTemplate
  name: string
  description: string
  layouts: Record<CanvasPreset, TemplateLayout>
  defaults: Record<string, MultiWidgetType>
  maxActivities?: number
  editorModes?: EditorMode[]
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
      'sec-1': 'mostActiveMonth',
      'tert-1': 'activityCount',
      'tert-2': 'totalElevGain',
      'tert-3': 'totalTime',
    },
  },
  cinematic_band: {
    id: 'cinematic_band',
    name: 'Cinematic Band',
    description: 'Hero title band with bottom stat rail over a full map.',
    layouts: cinematicBandLayouts,
    defaults: {
      hero: 'totalDistance',
      'sec-1': 'mostActiveMonth',
      'sec-2': 'activityCount',
      'tert-1': 'totalTime',
      'tert-2': 'totalElevGain',
      'tert-3': 'mostActiveMonth',
    },
    maxActivities: 20,
  },
  atlas_wall: {
    id: 'atlas_wall',
    name: 'Atlas Wall',
    description: 'Framed map crown plus balanced aggregate board.',
    layouts: atlasWallLayouts,
    defaults: {
      hero: 'mostActiveMonth',
      'sec-1': 'totalDistance',
      'sec-2': 'activityCount',
      'tert-1': 'totalTime',
      'tert-2': 'totalElevGain',
      'tert-3': 'mostActiveMonth',
    },
    maxActivities: 20,
  },
  contour_columns: {
    id: 'contour_columns',
    name: 'Contour Columns',
    description: 'Central route spine with mirrored side statistics.',
    layouts: contourColumnsLayouts,
    defaults: {
      hero: 'mostActiveMonth',
      'sec-1': 'totalDistance',
      'sec-2': 'totalElevGain',
      'tert-1': 'fastestAvgSpeed',
      'tert-2': 'activityCount',
      'tert-3': 'highestSingleElevGain',
    },
    maxActivities: 20,
  },
  signal_cards: {
    id: 'signal_cards',
    name: 'Signal Cards',
    description: 'Map-led deck with compact metric cards.',
    layouts: signalCardsLayouts,
    defaults: {
      hero: 'totalDistance',
      'sec-1': 'totalTime',
      'sec-2': 'totalElevGain',
      'sec-3': 'activityCount',
      'tert-1': 'longestActivity',
      'tert-2': 'fastestAvgSpeed',
      'tert-3': 'highestSingleElevGain',
    },
    maxActivities: 20,
  },
  elevation_story: {
    id: 'elevation_story',
    name: 'Elevation Story',
    description: 'Topographic storytelling with layered aggregate rows.',
    layouts: elevationStoryLayouts,
    defaults: {
      hero: 'totalElevGain',
      'sec-1': 'totalDistance',
      'sec-2': 'totalTime',
      'tert-1': 'highestSingleElevGain',
      'tert-2': 'longestActivity',
      'tert-3': 'activityCount',
    },
    maxActivities: 20,
  },
  route_radar: {
    id: 'route_radar',
    name: 'Route Radar',
    description: 'Compact map target with quick performance ring.',
    layouts: routeRadarLayouts,
    defaults: {
      hero: 'activityCount',
      'sec-1': 'totalTime',
      'sec-2': 'totalElevGain',
      'sec-3': 'calculatedAvgSpeed',
      'tert-1': 'longestActivity',
    },
    maxActivities: 20,
    editorModes: ['photo'],
  },
  twin_panorama: {
    id: 'twin_panorama',
    name: 'Twin Panorama',
    description: 'Hard split panorama with stats on a dedicated panel.',
    layouts: twinPanoramaLayouts,
    defaults: {
      hero: 'mostActiveMonth',
      'sec-1': 'totalDistance',
      'sec-2': 'activityCount',
      'tert-1': 'totalTime',
      'tert-2': 'totalElevGain',
      'tert-3': 'mostActiveMonth',
    },
    maxActivities: 20,
  },
  chrono_columns: {
    id: 'chrono_columns',
    name: 'Chrono Columns',
    description: 'Time-focused composition with side anchors and center map.',
    layouts: chronoColumnsLayouts,
    defaults: {
      hero: 'mostActiveMonth',
      'sec-1': 'activityCount',
      'sec-2': 'mostActiveMonth',
      'tert-1': 'totalDistance',
      'tert-2': 'totalTime',
      'tert-3': 'totalElevGain',
    },
    maxActivities: 20,
  },
  summit_board: {
    id: 'summit_board',
    name: 'Summit Board',
    description: 'Big aggregate hero with map as supporting artifact.',
    layouts: summitBoardLayouts,
    defaults: {
      hero: 'totalDistance',
      'sec-1': 'mostActiveMonth',
      'sec-2': 'activityCount',
      'tert-1': 'totalTime',
      'tert-2': 'totalElevGain',
      'tert-3': 'fastestAvgSpeed',
    },
    maxActivities: 20,
  },
  ledger_focus: {
    id: 'ledger_focus',
    name: 'Ledger Focus',
    description: 'Disciplined ledger rows paired with a route header.',
    layouts: ledgerFocusLayouts,
    defaults: {
      hero: 'mostActiveMonth',
      'sec-1': 'totalDistance',
      'sec-2': 'totalTime',
      'sec-3': 'totalElevGain',
      'tert-1': 'activityCount',
      'tert-2': 'longestActivity',
      'tert-3': 'mostActiveMonth',
    },
    maxActivities: 20,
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
    maxActivities: 20,
  },
  timeline_ribbon: {
    id: 'timeline_ribbon',
    name: 'Timeline Ribbon',
    description: 'Chronological strip with thumbnails and cumulative chart.',
    layouts: timelineRibbonLayouts,
    defaults: {
      hero: 'totalDistance',
      'sec-1': 'mostActiveMonth',
      'sec-2': 'activityCount',
    },
    maxActivities: 20,
    disabledPresets: ['9:16'],
  },
}

export const MULTI_TEMPLATE_ORDER: MultiLayoutTemplate[] = [
  'unified_canvas',
  'map_dominant',
  'split_magazine',
  'stats_hero',
  'cinematic_band',
  'atlas_wall',
  'contour_columns',
  'signal_cards',
  'elevation_story',
  'route_radar',
  'twin_panorama',
  'chrono_columns',
  'summit_board',
  'ledger_focus',
  'grid_atlas',
  'timeline_ribbon',
]

export function isMultiTemplateAvailableInMode(templateId: MultiLayoutTemplate, editorMode: EditorMode) {
  const modes = MULTI_TEMPLATES[templateId].editorModes
  return !modes || modes.includes(editorMode)
}

export function getFirstAvailableMultiTemplate(editorMode: EditorMode) {
  return MULTI_TEMPLATE_ORDER.find((id) => isMultiTemplateAvailableInMode(id, editorMode)) ?? 'unified_canvas'
}

export function coerceMultiTemplateForEditorMode(templateId: MultiLayoutTemplate, editorMode: EditorMode) {
  return isMultiTemplateAvailableInMode(templateId, editorMode)
    ? templateId
    : getFirstAvailableMultiTemplate(editorMode)
}
