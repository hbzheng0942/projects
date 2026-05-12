import mapboxgl from '../../../lib/maplibre'
import type { ActivityRecord, TrailColorMode } from '../../../types/activitySet'
import type { TrailStyle } from '../../../types/canvas'
import { CHRONOLOGICAL_COLOR_STOPS } from '../../../lib/constants'

// Neon palette — cycles per trail
const NEON_PALETTE = ['#00FFFF', '#FF00FF', '#00FF88', '#FF6600', '#FF00AA', '#FFFF00', '#00AAFF']
// Aurora: blue → cyan → green → purple
const AURORA_STOPS: [number, string][] = [[0, '#0044FF'], [0.33, '#00CCFF'], [0.66, '#00FF88'], [1, '#9900FF']]
// Sunset: deep red → orange → warm yellow
const SUNSET_STOPS: [number, string][] = [[0, '#CC0022'], [0.4, '#FF6600'], [0.75, '#FFAA00'], [1, '#FFE000']]

export interface MultiTrailContext {
  activities: ActivityRecord[]
  activeIds: string[]
  trailStyle: TrailStyle
  colorMode: TrailColorMode
}

const MULTI_LAYER_IDS = new Set(['multi-bloom', 'multi-glow', 'multi-core'])

export function isMultiTrailLayer(id: string): boolean {
  return MULTI_LAYER_IDS.has(id)
}

/** Build a FeatureCollection with one feature per active activity. */
function buildFeatureCollection(ctx: MultiTrailContext): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const active = new Set(ctx.activeIds)
  const ordered = ctx.activities.filter((a) => active.has(a.id) && a.data && !a.parseError)
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = ordered.map((rec, idx) => {
    const color = computeFeatureColor(rec, idx, ordered.length, ctx)
    return {
      type: 'Feature',
      geometry: rec.data!.geojson.geometry,
      properties: {
        id: rec.id,
        activityType: rec.activityType,
        colorIndex: idx,
        color,
      },
    }
  })
  return { type: 'FeatureCollection', features }
}

function computeFeatureColor(
  _rec: ActivityRecord,
  idx: number,
  total: number,
  ctx: MultiTrailContext,
): string {
  const t = total <= 1 ? 0 : idx / (total - 1)
  switch (ctx.colorMode) {
    case 'uniform':
    case 'heatmap':
      return ctx.trailStyle.color
    case 'chronological':
      return interpolateStops(t, CHRONOLOGICAL_COLOR_STOPS)
    case 'neon':
      return NEON_PALETTE[idx % NEON_PALETTE.length]
    case 'aurora':
      return interpolateStops(t, AURORA_STOPS)
    case 'sunset':
      return interpolateStops(t, SUNSET_STOPS)
  }
}

function interpolateStops(t: number, stops: readonly [number, string][]): string {
  const clamped = Math.max(0, Math.min(1, t))
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i]
    const [b, cb] = stops[i + 1]
    if (clamped >= a && clamped <= b) {
      const local = b === a ? 0 : (clamped - a) / (b - a)
      return mixHex(ca, cb, local)
    }
  }
  return stops[stops.length - 1][1]
}

function mixHex(a: string, b: string, t: number): string {
  const pa = parseHex(a)
  const pb = parseHex(b)
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t)
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t)
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t)
  return `#${[r, g, bl].map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

function parseHex(h: string): [number, number, number] {
  const s = h.replace('#', '')
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]
}

/**
 * Opacity values per layer.
 * Heatmap uses very low core opacity so trail overlaps accumulate visually —
 * single trail ≈18%, five trails ≈65%, nine trails ≈82%.
 * Bloom/glow are boosted to reinforce dense clusters.
 */
function layerOpacities(colorMode: TrailColorMode, glowIntensity: number) {
  if (colorMode === 'heatmap') {
    return { bloomOpacity: 0.18, glowOpacity: 0.35, coreOpacity: 0.18 }
  }
  return {
    bloomOpacity: clampOpacity(0.05 * glowIntensity),
    glowOpacity: clampOpacity(0.15 * glowIntensity),
    coreOpacity: 1,
  }
}

function clampOpacity(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.max(0, Math.min(1, value))
}

/** Install the 3-layer bloom/glow/core trail pipeline for a multi-activity set. Idempotent. */
export function addMultiTrailLayers(map: mapboxgl.Map, ctx: MultiTrailContext) {
  const data = buildFeatureCollection(ctx)
  const existing = map.getSource('multi-trails') as mapboxgl.GeoJSONSource | undefined
  if (existing) {
    existing.setData(data as GeoJSON.GeoJSON)
    // Also refresh paint so initial style.load with stale ctx gets corrected
    updateMultiTrailPaint(map, ctx)
    return
  }

  map.addSource('multi-trails', { type: 'geojson', data: data as GeoJSON.GeoJSON })

  const { trailStyle, colorMode } = ctx
  const { bloomOpacity, glowOpacity, coreOpacity } = layerOpacities(colorMode, trailStyle.glowIntensity)

  map.addLayer({
    id: 'multi-bloom',
    type: 'line',
    source: 'multi-trails',
    paint: {
      'line-color': ['get', 'color'],
      'line-width': trailStyle.thickness * 4,
      'line-opacity': bloomOpacity,
      'line-blur': trailStyle.thickness * 3,
    },
    layout: { 'line-cap': 'round', 'line-join': 'round' },
  })

  map.addLayer({
    id: 'multi-glow',
    type: 'line',
    source: 'multi-trails',
    paint: {
      'line-color': ['get', 'color'],
      'line-width': trailStyle.thickness * 2,
      'line-opacity': glowOpacity,
      'line-blur': trailStyle.thickness,
    },
    layout: { 'line-cap': 'round', 'line-join': 'round' },
  })

  map.addLayer({
    id: 'multi-core',
    type: 'line',
    source: 'multi-trails',
    paint: {
      'line-color': ['get', 'color'],
      'line-width': trailStyle.thickness,
      'line-opacity': coreOpacity,
    },
    layout: { 'line-cap': 'round', 'line-join': 'round' },
  })
}

export function updateMultiTrailData(map: mapboxgl.Map, ctx: MultiTrailContext) {
  const src = map.getSource('multi-trails') as mapboxgl.GeoJSONSource | undefined
  if (!src) return
  src.setData(buildFeatureCollection(ctx) as GeoJSON.GeoJSON)
}

export function updateMultiTrailPaint(map: mapboxgl.Map, ctx: MultiTrailContext) {
  const { trailStyle, colorMode } = ctx
  const { bloomOpacity, glowOpacity, coreOpacity } = layerOpacities(colorMode, trailStyle.glowIntensity)
  try {
    if (map.getLayer('multi-bloom')) {
      map.setPaintProperty('multi-bloom', 'line-width', trailStyle.thickness * 4)
      map.setPaintProperty('multi-bloom', 'line-opacity', bloomOpacity)
      map.setPaintProperty('multi-bloom', 'line-blur', trailStyle.thickness * 3)
    }
    if (map.getLayer('multi-glow')) {
      map.setPaintProperty('multi-glow', 'line-width', trailStyle.thickness * 2)
      map.setPaintProperty('multi-glow', 'line-opacity', glowOpacity)
      map.setPaintProperty('multi-glow', 'line-blur', trailStyle.thickness)
    }
    if (map.getLayer('multi-core')) {
      map.setPaintProperty('multi-core', 'line-width', trailStyle.thickness)
      map.setPaintProperty('multi-core', 'line-opacity', coreOpacity)
    }
  } catch {
    /* layers not yet ready — will be applied on next update */
  }
}

export function refitMultiTrails(
  map: mapboxgl.Map,
  bounds: { north: number; south: number; east: number; west: number },
  containerW: number,
  containerH: number,
) {
  const pad = Math.max(20, Math.min(containerW, containerH) * 0.08)
  const spanDeg = Math.max(bounds.north - bounds.south, bounds.east - bounds.west)
  let maxZoom = 14.4
  if (spanDeg < 0.03) maxZoom = 15.2
  if (spanDeg < 0.01) maxZoom = 15.8
  map.fitBounds(
    [
      [bounds.west, bounds.south],
      [bounds.east, bounds.north],
    ],
    { padding: pad, duration: 0, maxZoom },
  )
}
