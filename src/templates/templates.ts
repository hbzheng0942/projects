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

// ─────────────────────────────────────────────────────────────────────────────
// 7. CINEMATIC BAND — full map with top hero band + bottom stat rail
// ─────────────────────────────────────────────────────────────────────────────

const cinematicBandLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.06, 0.05, 0.58, 0.11, { textAlign: 'left', fontScale: 1.08 }),
      slot('sec-1', 'secondary', 0.70, 0.06, 0.22, 0.05, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.70, 0.12, 0.22, 0.05, { textAlign: 'right' }),
      slot('map', 'map', 0, 0.22, 1, 0.48),
      slot('tert-1', 'tertiary', 0.08, 0.82, 0.24, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.82, 0.24, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.82, 0.24, 0.08, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.06, 0.05, 0.58, 0.10, { textAlign: 'left', fontScale: 1.05 }),
      slot('sec-1', 'secondary', 0.70, 0.06, 0.22, 0.045, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.70, 0.115, 0.22, 0.045, { textAlign: 'right' }),
      slot('map', 'map', 0, 0.20, 1, 0.52),
      slot('tert-1', 'tertiary', 0.08, 0.84, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.84, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.84, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.06, 0.04, 0.68, 0.08, { textAlign: 'left', fontScale: 1.02 }),
      slot('sec-1', 'secondary', 0.06, 0.13, 0.40, 0.045, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.54, 0.13, 0.40, 0.045, { textAlign: 'right' }),
      slot('map', 'map', 0, 0.22, 1, 0.46),
      slot('tert-1', 'tertiary', 0.08, 0.84, 0.24, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.84, 0.24, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.84, 0.24, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.05, 0.06, 0.42, 0.14, { textAlign: 'left', fontScale: 1.05 }),
      slot('sec-1', 'secondary', 0.53, 0.07, 0.18, 0.06, { textAlign: 'center' }),
      slot('sec-2', 'secondary', 0.77, 0.07, 0.15, 0.06, { textAlign: 'right' }),
      slot('map', 'map', 0, 0.24, 1, 0.46),
      slot('tert-1', 'tertiary', 0.05, 0.82, 0.22, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.82, 0.22, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.73, 0.82, 0.22, 0.10, { textAlign: 'right' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. ATLAS GRID — map crown + compact grid below
// ─────────────────────────────────────────────────────────────────────────────

const atlasGridLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.05, 0.07, 0.18, 0.24, { textAlign: 'left', fontScale: 0.92 }),
      slot('sec-1', 'secondary', 0.05, 0.36, 0.18, 0.11, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.05, 0.50, 0.18, 0.11, { textAlign: 'left' }),
      slot('map', 'map', 0.28, 0.07, 0.67, 0.50),
      slot('sec-3', 'secondary', 0.28, 0.62, 0.67, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.28, 0.78, 0.20, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.52, 0.78, 0.20, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.75, 0.78, 0.20, 0.08, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.05, 0.06, 0.18, 0.22, { textAlign: 'left', fontScale: 0.88 }),
      slot('sec-1', 'secondary', 0.05, 0.32, 0.18, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.05, 0.45, 0.18, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.28, 0.06, 0.67, 0.54),
      slot('sec-3', 'secondary', 0.28, 0.64, 0.67, 0.09, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.28, 0.78, 0.20, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.52, 0.78, 0.20, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.75, 0.78, 0.20, 0.08, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.06, 0.05, 0.88, 0.08, { textAlign: 'left', fontScale: 0.92 }),
      slot('map', 'map', 0.06, 0.16, 0.88, 0.34),
      slot('sec-1', 'secondary', 0.06, 0.56, 0.40, 0.07, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.54, 0.56, 0.40, 0.07, { textAlign: 'right' }),
      slot('sec-3', 'secondary', 0.06, 0.66, 0.88, 0.07, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.06, 0.78, 0.26, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.37, 0.78, 0.26, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.78, 0.26, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.05, 0.10, 0.18, 0.28, { textAlign: 'left', fontScale: 0.9 }),
      slot('sec-1', 'secondary', 0.05, 0.44, 0.18, 0.12, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.05, 0.60, 0.18, 0.12, { textAlign: 'left' }),
      slot('map', 'map', 0.30, 0.08, 0.50, 0.72),
      slot('sec-3', 'secondary', 0.84, 0.14, 0.11, 0.26, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.84, 0.46, 0.11, 0.10, { textAlign: 'right' }),
      slot('tert-2', 'tertiary', 0.84, 0.60, 0.11, 0.10, { textAlign: 'right' }),
      slot('tert-3', 'tertiary', 0.84, 0.74, 0.11, 0.10, { textAlign: 'right' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. DIAGONAL HERO — map plus cascading diagonal stat composition
// ─────────────────────────────────────────────────────────────────────────────

const diagonalHeroLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('sec-1', 'secondary', 0.58, 0.12, 0.26, 0.09, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.68, 0.25, 0.22, 0.09, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.30, 0.46, 0.18, 0.07, { textAlign: 'center' }),
      slot('tert-2', 'tertiary', 0.47, 0.58, 0.18, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.64, 0.70, 0.18, 0.07, { textAlign: 'center' }),
      slot('hero', 'hero', 0.08, 0.72, 0.48, 0.16, { textAlign: 'left', fontScale: 1.12 }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('sec-1', 'secondary', 0.58, 0.10, 0.28, 0.08, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.68, 0.22, 0.22, 0.08, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.28, 0.40, 0.20, 0.06, { textAlign: 'center' }),
      slot('tert-2', 'tertiary', 0.46, 0.51, 0.20, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.64, 0.62, 0.20, 0.06, { textAlign: 'center' }),
      slot('hero', 'hero', 0.08, 0.73, 0.50, 0.14, { textAlign: 'left', fontScale: 1.08 }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('sec-1', 'secondary', 0.58, 0.11, 0.30, 0.06, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.67, 0.21, 0.24, 0.06, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.22, 0.38, 0.22, 0.05, { textAlign: 'center' }),
      slot('tert-2', 'tertiary', 0.40, 0.49, 0.22, 0.05, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.58, 0.60, 0.22, 0.05, { textAlign: 'center' }),
      slot('hero', 'hero', 0.08, 0.75, 0.56, 0.12, { textAlign: 'left', fontScale: 1.05 }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0, 0, 1, 1),
      slot('sec-1', 'secondary', 0.58, 0.12, 0.18, 0.10, { textAlign: 'center' }),
      slot('sec-2', 'secondary', 0.78, 0.24, 0.14, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.34, 0.48, 0.14, 0.08, { textAlign: 'center' }),
      slot('tert-2', 'tertiary', 0.50, 0.60, 0.14, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.72, 0.14, 0.08, { textAlign: 'center' }),
      slot('hero', 'hero', 0.08, 0.74, 0.34, 0.16, { textAlign: 'left', fontScale: 1.08 }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. TWIN PANEL — map + stat board in a strict two-panel split
// ─────────────────────────────────────────────────────────────────────────────

const twinPanelLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0.06, 0.06, 0.48, 0.48),
      slot('hero', 'hero', 0.60, 0.08, 0.28, 0.18, { textAlign: 'left', fontScale: 1.04 }),
      slot('sec-1', 'secondary', 0.60, 0.30, 0.28, 0.09, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.60, 0.42, 0.28, 0.09, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.06, 0.62, 0.82, 0.09, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.06, 0.78, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.35, 0.78, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.64, 0.78, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0.06, 0.06, 0.48, 0.44),
      slot('hero', 'hero', 0.60, 0.08, 0.28, 0.16, { textAlign: 'left', fontScale: 1.02 }),
      slot('sec-1', 'secondary', 0.60, 0.28, 0.28, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.60, 0.39, 0.28, 0.08, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.06, 0.57, 0.82, 0.08, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.06, 0.72, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.35, 0.72, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.64, 0.72, 0.24, 0.07, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0.06, 0.06, 0.88, 0.28),
      slot('hero', 'hero', 0.08, 0.40, 0.84, 0.10, { textAlign: 'left', fontScale: 1.03 }),
      slot('sec-1', 'secondary', 0.08, 0.54, 0.40, 0.07, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.52, 0.54, 0.40, 0.07, { textAlign: 'right' }),
      slot('sec-3', 'secondary', 0.08, 0.65, 0.84, 0.07, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.79, 0.24, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.79, 0.24, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.79, 0.24, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.05, 0.10, 0.24, 0.20, { textAlign: 'left', fontScale: 1.02 }),
      slot('sec-1', 'secondary', 0.05, 0.34, 0.24, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.05, 0.47, 0.24, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.36, 0.08, 0.59, 0.54),
      slot('sec-3', 'secondary', 0.36, 0.69, 0.59, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.36, 0.84, 0.17, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.58, 0.84, 0.17, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.79, 0.84, 0.16, 0.08, { textAlign: 'right' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. SUMMIT FOCUS — compact map thumbnail + oversized typography field
// ─────────────────────────────────────────────────────────────────────────────

const summitFocusLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.06, 0.10, 0.44, 0.24, { textAlign: 'left', fontScale: 1.14 }),
      slot('sec-1', 'secondary', 0.06, 0.38, 0.34, 0.09, { textAlign: 'left' }),
      slot('map', 'map', 0.60, 0.10, 0.28, 0.22),
      slot('sec-2', 'secondary', 0.60, 0.37, 0.28, 0.08, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.06, 0.74, 0.24, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.36, 0.74, 0.24, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.74, 0.22, 0.08, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.06, 0.09, 0.44, 0.22, { textAlign: 'left', fontScale: 1.10 }),
      slot('sec-1', 'secondary', 0.06, 0.34, 0.34, 0.08, { textAlign: 'left' }),
      slot('map', 'map', 0.60, 0.09, 0.28, 0.20),
      slot('sec-2', 'secondary', 0.60, 0.34, 0.28, 0.07, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.06, 0.66, 0.24, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.36, 0.66, 0.24, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.66, 0.22, 0.07, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.08, 0.08, 0.84, 0.14, { textAlign: 'left', fontScale: 1.08 }),
      slot('sec-1', 'secondary', 0.08, 0.24, 0.84, 0.06, { textAlign: 'left' }),
      slot('map', 'map', 0.18, 0.36, 0.64, 0.18),
      slot('sec-2', 'secondary', 0.08, 0.61, 0.84, 0.06, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.08, 0.76, 0.24, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.76, 0.24, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.76, 0.24, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.06, 0.14, 0.34, 0.28, { textAlign: 'left', fontScale: 1.10 }),
      slot('sec-1', 'secondary', 0.06, 0.48, 0.24, 0.10, { textAlign: 'left' }),
      slot('map', 'map', 0.56, 0.12, 0.28, 0.34),
      slot('sec-2', 'secondary', 0.56, 0.52, 0.28, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.06, 0.78, 0.18, 0.10, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.34, 0.78, 0.18, 0.10, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.66, 0.78, 0.18, 0.10, { textAlign: 'right' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. ROUTE CHIP — compact map capsule with dense metric rail
// ─────────────────────────────────────────────────────────────────────────────

const routeChipLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0.18, 0.10, 0.64, 0.22),
      slot('hero', 'hero', 0.12, 0.42, 0.76, 0.18, { textAlign: 'center', fontScale: 1.08 }),
      slot('sec-1', 'secondary', 0.10, 0.70, 0.30, 0.10),
      slot('sec-2', 'secondary', 0.60, 0.70, 0.30, 0.10, { textAlign: 'right' }),
      slot('sec-3', 'secondary', 0.10, 0.82, 0.30, 0.10),
      slot('sec-4', 'secondary', 0.60, 0.82, 0.30, 0.10, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0.18, 0.08, 0.64, 0.20),
      slot('hero', 'hero', 0.12, 0.36, 0.76, 0.16, { textAlign: 'center', fontScale: 1.05 }),
      slot('sec-1', 'secondary', 0.10, 0.62, 0.30, 0.09),
      slot('sec-2', 'secondary', 0.60, 0.62, 0.30, 0.09, { textAlign: 'right' }),
      slot('sec-3', 'secondary', 0.10, 0.73, 0.30, 0.09),
      slot('sec-4', 'secondary', 0.60, 0.73, 0.30, 0.09, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0.14, 0.08, 0.72, 0.16),
      slot('hero', 'hero', 0.10, 0.32, 0.80, 0.14, { textAlign: 'center', fontScale: 1.02 }),
      slot('sec-1', 'secondary', 0.10, 0.58, 0.34, 0.08),
      slot('sec-2', 'secondary', 0.56, 0.58, 0.34, 0.08, { textAlign: 'right' }),
      slot('sec-3', 'secondary', 0.10, 0.69, 0.34, 0.08),
      slot('sec-4', 'secondary', 0.56, 0.69, 0.34, 0.08, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0.18, 0.12, 0.36, 0.18),
      slot('hero', 'hero', 0.58, 0.12, 0.28, 0.18, { textAlign: 'left', fontScale: 1.02 }),
      slot('sec-1', 'secondary', 0.08, 0.54, 0.18, 0.12),
      slot('sec-2', 'secondary', 0.30, 0.54, 0.18, 0.12),
      slot('sec-3', 'secondary', 0.58, 0.54, 0.18, 0.12),
      slot('sec-4', 'secondary', 0.78, 0.54, 0.14, 0.12, { textAlign: 'right' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. HORIZON STRIP — cinematic map stripe with headline rail
// ─────────────────────────────────────────────────────────────────────────────

const horizonStripLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('hero', 'hero', 0.10, 0.08, 0.80, 0.10, { textAlign: 'center', fontScale: 1.04 }),
      slot('map', 'map', 0, 0.38, 1, 0.18),
      slot('sec-1', 'secondary', 0.10, 0.66, 0.34, 0.09, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.56, 0.66, 0.34, 0.09, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.10, 0.82, 0.22, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.82, 0.22, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.82, 0.22, 0.07, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('hero', 'hero', 0.10, 0.07, 0.80, 0.09, { textAlign: 'center', fontScale: 1.02 }),
      slot('map', 'map', 0, 0.34, 1, 0.18),
      slot('sec-1', 'secondary', 0.10, 0.62, 0.34, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.56, 0.62, 0.34, 0.08, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.10, 0.77, 0.22, 0.07, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.77, 0.22, 0.07, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.77, 0.22, 0.07, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('hero', 'hero', 0.10, 0.08, 0.80, 0.08, { textAlign: 'center' }),
      slot('map', 'map', 0, 0.34, 1, 0.14),
      slot('sec-1', 'secondary', 0.10, 0.58, 0.80, 0.06, { textAlign: 'center' }),
      slot('sec-2', 'secondary', 0.10, 0.67, 0.80, 0.06, { textAlign: 'center' }),
      slot('tert-1', 'tertiary', 0.10, 0.80, 0.22, 0.06, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.80, 0.22, 0.06, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.68, 0.80, 0.22, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('hero', 'hero', 0.12, 0.10, 0.76, 0.12, { textAlign: 'center' }),
      slot('map', 'map', 0, 0.38, 1, 0.18),
      slot('sec-1', 'secondary', 0.14, 0.70, 0.22, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.64, 0.70, 0.22, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.14, 0.84, 0.16, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.42, 0.84, 0.16, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.70, 0.84, 0.16, 0.08, { textAlign: 'right' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. POSTCARD — map card with caption block and compact meta
// ─────────────────────────────────────────────────────────────────────────────

const postcardLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0.22, 0.08, 0.68, 0.42),
      slot('hero', 'hero', 0.08, 0.60, 0.42, 0.14, { textAlign: 'left', fontScale: 0.98 }),
      slot('sec-1', 'secondary', 0.58, 0.60, 0.28, 0.09, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.08, 0.78, 0.36, 0.09, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.58, 0.74, 0.10, 0.14, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.72, 0.74, 0.10, 0.14, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.86, 0.74, 0.06, 0.14, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0.18, 0.08, 0.72, 0.40),
      slot('hero', 'hero', 0.08, 0.58, 0.42, 0.12, { textAlign: 'left', fontScale: 0.96 }),
      slot('sec-1', 'secondary', 0.58, 0.58, 0.28, 0.08, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.08, 0.74, 0.36, 0.08, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.58, 0.70, 0.10, 0.12, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.72, 0.70, 0.10, 0.12, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.86, 0.70, 0.06, 0.12, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0.12, 0.08, 0.76, 0.26),
      slot('hero', 'hero', 0.10, 0.44, 0.52, 0.10, { textAlign: 'left', fontScale: 0.95 }),
      slot('sec-1', 'secondary', 0.68, 0.44, 0.20, 0.07, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.10, 0.60, 0.52, 0.07, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.68, 0.58, 0.08, 0.12, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.80, 0.58, 0.08, 0.12, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.90, 0.58, 0.05, 0.12, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0.18, 0.12, 0.42, 0.54),
      slot('hero', 'hero', 0.66, 0.14, 0.22, 0.20, { textAlign: 'left', fontScale: 0.96 }),
      slot('sec-1', 'secondary', 0.66, 0.38, 0.22, 0.10, { textAlign: 'right' }),
      slot('sec-2', 'secondary', 0.10, 0.74, 0.36, 0.10, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.66, 0.58, 0.08, 0.18, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.78, 0.58, 0.08, 0.18, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.90, 0.58, 0.05, 0.18, { textAlign: 'right' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. PULSE COLUMNS — center map spine with mirrored metric columns
// ─────────────────────────────────────────────────────────────────────────────

const pulseColumnsLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0.39, 0.08, 0.22, 0.62),
      slot('hero', 'hero', 0.08, 0.12, 0.20, 0.18, { textAlign: 'left', fontScale: 0.96 }),
      slot('sec-1', 'secondary', 0.08, 0.34, 0.18, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.08, 0.48, 0.18, 0.10, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.74, 0.20, 0.18, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.74, 0.36, 0.18, 0.10, { textAlign: 'right' }),
      slot('tert-2', 'tertiary', 0.08, 0.82, 0.26, 0.07, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.66, 0.82, 0.26, 0.07, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0.39, 0.08, 0.22, 0.58),
      slot('hero', 'hero', 0.08, 0.11, 0.20, 0.16, { textAlign: 'left', fontScale: 0.94 }),
      slot('sec-1', 'secondary', 0.08, 0.31, 0.18, 0.09, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.08, 0.44, 0.18, 0.09, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.74, 0.19, 0.18, 0.09, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.74, 0.33, 0.18, 0.09, { textAlign: 'right' }),
      slot('tert-2', 'tertiary', 0.08, 0.76, 0.26, 0.07, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.66, 0.76, 0.26, 0.07, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0.41, 0.10, 0.18, 0.48),
      slot('hero', 'hero', 0.08, 0.12, 0.18, 0.14, { textAlign: 'left', fontScale: 0.92 }),
      slot('sec-1', 'secondary', 0.08, 0.30, 0.16, 0.08, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.08, 0.42, 0.16, 0.08, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.76, 0.20, 0.16, 0.08, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.76, 0.32, 0.16, 0.08, { textAlign: 'right' }),
      slot('tert-2', 'tertiary', 0.08, 0.68, 0.24, 0.06, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.68, 0.68, 0.24, 0.06, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0.41, 0.10, 0.18, 0.64),
      slot('hero', 'hero', 0.08, 0.14, 0.16, 0.20, { textAlign: 'left', fontScale: 0.92 }),
      slot('sec-1', 'secondary', 0.08, 0.38, 0.16, 0.10, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.08, 0.52, 0.16, 0.10, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.76, 0.22, 0.16, 0.10, { textAlign: 'right' }),
      slot('tert-1', 'tertiary', 0.76, 0.36, 0.16, 0.10, { textAlign: 'right' }),
      slot('tert-2', 'tertiary', 0.08, 0.82, 0.24, 0.08, { textAlign: 'left' }),
      slot('tert-3', 'tertiary', 0.68, 0.82, 0.24, 0.08, { textAlign: 'right' }),
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// 16. TERRAIN LEDGER — topo-like ledger rows under a map header
// ─────────────────────────────────────────────────────────────────────────────

const terrainLedgerLayouts: Record<CanvasPreset, TemplateLayout> = {
  '1:1': {
    slots: [
      slot('map', 'map', 0.06, 0.06, 0.88, 0.30),
      slot('hero', 'hero', 0.06, 0.44, 0.88, 0.11, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.06, 0.60, 0.88, 0.07, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.06, 0.71, 0.88, 0.07, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.06, 0.82, 0.88, 0.07, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.06, 0.92, 0.24, 0.05, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.92, 0.24, 0.05, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.70, 0.92, 0.24, 0.05, { textAlign: 'right' }),
    ],
  },
  '3:4': {
    slots: [
      slot('map', 'map', 0.06, 0.06, 0.88, 0.28),
      slot('hero', 'hero', 0.06, 0.40, 0.88, 0.10, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.06, 0.55, 0.88, 0.06, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.06, 0.65, 0.88, 0.06, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.06, 0.75, 0.88, 0.06, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.06, 0.86, 0.24, 0.05, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.86, 0.24, 0.05, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.70, 0.86, 0.24, 0.05, { textAlign: 'right' }),
    ],
  },
  '9:16': {
    slots: [
      slot('map', 'map', 0.06, 0.06, 0.88, 0.20),
      slot('hero', 'hero', 0.06, 0.34, 0.88, 0.08, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.06, 0.48, 0.88, 0.05, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.06, 0.58, 0.88, 0.05, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.06, 0.68, 0.88, 0.05, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.06, 0.82, 0.24, 0.05, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.38, 0.82, 0.24, 0.05, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.70, 0.82, 0.24, 0.05, { textAlign: 'right' }),
    ],
  },
  '16:9': {
    slots: [
      slot('map', 'map', 0.06, 0.10, 0.40, 0.26),
      slot('hero', 'hero', 0.54, 0.10, 0.36, 0.12, { textAlign: 'left' }),
      slot('sec-1', 'secondary', 0.54, 0.30, 0.36, 0.09, { textAlign: 'left' }),
      slot('sec-2', 'secondary', 0.54, 0.44, 0.36, 0.09, { textAlign: 'left' }),
      slot('sec-3', 'secondary', 0.54, 0.58, 0.36, 0.09, { textAlign: 'left' }),
      slot('tert-1', 'tertiary', 0.06, 0.78, 0.18, 0.08, { textAlign: 'left' }),
      slot('tert-2', 'tertiary', 0.39, 0.78, 0.18, 0.08, { textAlign: 'center' }),
      slot('tert-3', 'tertiary', 0.72, 0.78, 0.18, 0.08, { textAlign: 'right' }),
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
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.98 },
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
  'cinematic-band': {
    id: 'cinematic-band',
    name: 'Cinematic Band',
    description: 'Film-like title band and grounded metric rail',
    layouts: cinematicBandLayouts,
    slotCaps: { hero: 1, secondary: 2, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'tert-1': 'elevation',
      'tert-2': 'heartRate',
      'tert-3': 'calories',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.98 },
      '16:9': { x: 0.5, y: 0.98 },
    },
  },
  'atlas-grid': {
    id: 'atlas-grid',
    name: 'Atlas Grid',
    description: 'Structured atlas board with map crown and metric matrix',
    layouts: atlasGridLayouts,
    slotCaps: { hero: 1, secondary: 3, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'sec-3': 'elevation',
      'tert-1': 'heartRate',
      'tert-2': 'speed',
      'tert-3': 'calories',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.985 },
      '16:9': { x: 0.82, y: 0.98 },
    },
  },
  'diagonal-hero': {
    id: 'diagonal-hero',
    name: 'Diagonal Hero',
    description: 'Cascading diagonal hierarchy for dramatic storytelling',
    layouts: diagonalHeroLayouts,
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
      '1:1': { x: 0.90, y: 0.97 },
      '3:4': { x: 0.90, y: 0.98 },
      '9:16': { x: 0.90, y: 0.985 },
      '16:9': { x: 0.93, y: 0.98 },
    },
  },
  'twin-panel': {
    id: 'twin-panel',
    name: 'Twin Panel',
    description: 'Balanced split of route map and stat narrative',
    layouts: twinPanelLayouts,
    slotCaps: { hero: 1, secondary: 3, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'sec-3': 'elevation',
      'tert-1': 'heartRate',
      'tert-2': 'speed',
      'tert-3': 'calories',
    },
    watermarkPositions: {
      '1:1': { x: 0.79, y: 0.97 },
      '3:4': { x: 0.79, y: 0.98 },
      '9:16': { x: 0.5, y: 0.985 },
      '16:9': { x: 0.79, y: 0.98 },
    },
  },
  'summit-focus': {
    id: 'summit-focus',
    name: 'Summit Focus',
    description: 'Big number first, map as supporting artifact',
    layouts: summitFocusLayouts,
    slotCaps: { hero: 1, secondary: 2, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'tert-1': 'elevation',
      'tert-2': 'heartRate',
      'tert-3': 'calories',
    },
    watermarkPositions: {
      '1:1': { x: 0.79, y: 0.97 },
      '3:4': { x: 0.79, y: 0.98 },
      '9:16': { x: 0.5, y: 0.985 },
      '16:9': { x: 0.5, y: 0.98 },
    },
  },
  'route-chip': {
    id: 'route-chip',
    name: 'Route Chip',
    description: 'Compact route capsule with dashboard-style strip',
    layouts: routeChipLayouts,
    slotCaps: { hero: 1, secondary: 4, tertiary: 0 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'sec-3': 'elevation',
      'sec-4': 'heartRate',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.985 },
      '16:9': { x: 0.5, y: 0.98 },
    },
  },
  'horizon-strip': {
    id: 'horizon-strip',
    name: 'Horizon Strip',
    description: 'Wide map strip with cinematic headline and ledger stats',
    layouts: horizonStripLayouts,
    slotCaps: { hero: 1, secondary: 2, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'tert-1': 'elevation',
      'tert-2': 'heartRate',
      'tert-3': 'calories',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.985 },
      '16:9': { x: 0.5, y: 0.98 },
    },
  },
  postcard: {
    id: 'postcard',
    name: 'Postcard',
    description: 'Framed map card with editorial caption rhythm',
    layouts: postcardLayouts,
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
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.985 },
      '16:9': { x: 0.82, y: 0.98 },
    },
  },
  'pulse-columns': {
    id: 'pulse-columns',
    name: 'Pulse Columns',
    description: 'Symmetric side columns framing a central map spine',
    layouts: pulseColumnsLayouts,
    slotCaps: { hero: 1, secondary: 3, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'sec-3': 'elevation',
      'tert-1': 'heartRate',
      'tert-2': 'speed',
      'tert-3': 'calories',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.97 },
      '3:4': { x: 0.5, y: 0.98 },
      '9:16': { x: 0.5, y: 0.985 },
      '16:9': { x: 0.5, y: 0.98 },
    },
  },
  'terrain-ledger': {
    id: 'terrain-ledger',
    name: 'Terrain Ledger',
    description: 'Topographic map header with disciplined stat ledger',
    layouts: terrainLedgerLayouts,
    slotCaps: { hero: 1, secondary: 3, tertiary: 3 },
    defaults: {
      hero: 'distance',
      'sec-1': 'time',
      'sec-2': 'avgSpeed',
      'sec-3': 'elevation',
      'tert-1': 'heartRate',
      'tert-2': 'speed',
      'tert-3': 'calories',
    },
    watermarkPositions: {
      '1:1': { x: 0.5, y: 0.995 },
      '3:4': { x: 0.5, y: 0.995 },
      '9:16': { x: 0.5, y: 0.995 },
      '16:9': { x: 0.5, y: 0.98 },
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
  'cinematic-band',
  'atlas-grid',
  'diagonal-hero',
  'twin-panel',
  'summit-focus',
  'route-chip',
  'horizon-strip',
  'postcard',
  'pulse-columns',
  'terrain-ledger',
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
