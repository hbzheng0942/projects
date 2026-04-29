import mapboxgl from '../../../lib/mapbox'
import bbox from '@turf/bbox'
import type { ActivityData } from '../../../types/activity'
import type { TrailStyle } from '../../../types/canvas'
import { computeGradientSegments, type GradientEncoding } from '../../../lib/trailGradient'

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

/** Haversine distance (metres) between two [lng, lat] pairs */
function haversine2D(a: [number, number], b: [number, number]): number {
  const R = 6371000
  const dLat = ((b[1] - a[1]) * Math.PI) / 180
  const dLon = ((b[0] - a[0]) * Math.PI) / 180
  const lat1 = (a[1] * Math.PI) / 180
  const lat2 = (b[1] * Math.PI) / 180
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
}

/**
 * Returns the coordinate along the polyline at the given distance fraction [0, 1],
 * interpolating between the two nearest vertices.
 */
function pointAtFraction(coords: [number, number][], fraction: number): [number, number] {
  const lengths: number[] = []
  let total = 0
  for (let i = 1; i < coords.length; i++) {
    const d = haversine2D(coords[i - 1], coords[i])
    lengths.push(d)
    total += d
  }
  const target = total * Math.max(0, Math.min(1, fraction))
  let cum = 0
  for (let i = 0; i < lengths.length; i++) {
    if (cum + lengths[i] >= target) {
      const t = lengths[i] === 0 ? 0 : (target - cum) / lengths[i]
      return [
        coords[i][0] + t * (coords[i + 1][0] - coords[i][0]),
        coords[i][1] + t * (coords[i + 1][1] - coords[i][1]),
      ]
    }
    cum += lengths[i]
  }
  return coords[coords.length - 1]
}

// ---------------------------------------------------------------------------
// Marker helpers
// ---------------------------------------------------------------------------

/** Create a canvas-based bubble (rounded rectangle) image for milestone markers */
function createBubbleImage(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 52
  canvas.height = 28
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#5b5d5e'
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1

  // Draw rounded rectangle (pill shape)
  const x = 1.5
  const y = 1.5
  const w = 49
  const h = 25
  const r = 12

  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()

  ctx.globalAlpha = 0.55
  ctx.fill()
  ctx.globalAlpha = 0.75
  ctx.stroke()

  return canvas
}

/** Checkered black-and-white circular end marker element */
function createCheckeredMarkerEl(): HTMLElement {
  const el = document.createElement('div')
  Object.assign(el.style, {
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    backgroundColor: '#fff',
    backgroundImage: [
      'linear-gradient(45deg, #111 25%, transparent 25%)',
      'linear-gradient(-45deg, #111 25%, transparent 25%)',
      'linear-gradient(45deg, transparent 75%, #111 75%)',
      'linear-gradient(-45deg, transparent 75%, #111 75%)',
    ].join(','),
    backgroundSize: '6px 6px',
    backgroundPosition: '0 0, 0 3px, 3px -3px, -3px 0px',
    border: '2px solid rgba(255,255,255,0.85)',
    boxShadow: '0 0.5px 3px rgba(0,0,0,0.5)',
    overflow: 'hidden',
  })
  return el
}

// ---------------------------------------------------------------------------
// Layer / source management
// ---------------------------------------------------------------------------

/** All layer IDs owned by this module — excluded from map-opacity dimming */
const TRAIL_LAYER_IDS = new Set([
  'trail-bloom',
  'trail-glow',
  'trail-core',
  'trail-gradient-core',
  'trail-milestone-bg',
  'trail-milestone-label',
])

/**
 * Adds the 3-layer bloom/glow/core trail, the gradient layer (hidden initially),
 * the milestone-marker layers (hidden initially), and start/end markers.
 *
 * Idempotent: no-ops if sources already exist (safe to call inside `style.load`).
 */
export function addTrailLayers(
  map: mapboxgl.Map,
  activity: ActivityData,
  trailStyle: TrailStyle,
) {
  if (map.getSource('trail')) return

  const coords = activity.geojson.geometry.coordinates as [number, number][]

  // --- Main trail (bloom / glow / core) ---
  map.addSource('trail', { type: 'geojson', data: activity.geojson })

  map.addLayer({
    id: 'trail-bloom',
    type: 'line',
    source: 'trail',
    paint: {
      'line-color': trailStyle.color,
      'line-width': trailStyle.thickness * 4,
      'line-opacity': 0.05 * trailStyle.glowIntensity,
      'line-blur': trailStyle.thickness * 2,
    },
    layout: { 'line-cap': 'round', 'line-join': 'round' },
  })

  map.addLayer({
    id: 'trail-glow',
    type: 'line',
    source: 'trail',
    paint: {
      'line-color': trailStyle.color,
      'line-width': trailStyle.thickness * 2,
      'line-opacity': 0.15 * trailStyle.glowIntensity,
      'line-blur': trailStyle.thickness,
    },
    layout: { 'line-cap': 'round', 'line-join': 'round' },
  })

  map.addLayer({
    id: 'trail-core',
    type: 'line',
    source: 'trail',
    paint: {
      'line-color': trailStyle.color,
      'line-width': trailStyle.thickness,
      'line-opacity': 1,
      'line-blur': 0,
    },
    layout: { 'line-cap': 'round', 'line-join': 'round' },
  })

  // --- Gradient layer (per-segment colours; hidden until encoding enabled) ---
  map.addSource('trail-gradient', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] } as GeoJSON.GeoJSON,
  })

  map.addLayer({
    id: 'trail-gradient-core',
    type: 'line',
    source: 'trail-gradient',
    paint: {
      'line-color': ['get', 'color'],
      'line-width': trailStyle.thickness,
      'line-opacity': 1,
    },
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
      visibility: 'none',
    },
  })

  // --- Milestone markers at 20 / 40 / 60 / 80 % of total distance ---
  const totalDistKm = activity.summary.distance / 1000
  const milestoneFeatures: GeoJSON.Feature<GeoJSON.Point>[] = [0.2, 0.4, 0.6, 0.8].map((frac) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: pointAtFraction(coords, frac) },
    properties: { label: `${Math.round(totalDistKm * frac)}` },
  }))

  map.addSource('trail-milestones', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: milestoneFeatures } as GeoJSON.GeoJSON,
  })

  // Register the bubble image
  try {
    const bubbleCanvas = createBubbleImage()
    const ctx = bubbleCanvas.getContext('2d')!
    const imageData = ctx.getImageData(0, 0, bubbleCanvas.width, bubbleCanvas.height)
    map.addImage('milestone-bubble', imageData, { pixelRatio: 2 })
  } catch {
    // Image already exists
  }

  // Bubble marker background (rounded rectangle)
  map.addLayer({
    id: 'trail-milestone-bg',
    type: 'symbol',
    source: 'trail-milestones',
    layout: {
      'icon-image': 'milestone-bubble',
      'icon-size': 1.2,
      'icon-allow-overlap': true,
      visibility: 'none',
    },
  })

  // Distance label — font stack must work for both Mapbox-hosted and local styles
  map.addLayer({
    id: 'trail-milestone-label',
    type: 'symbol',
    source: 'trail-milestones',
    layout: {
      'text-field': ['get', 'label'],
      'text-size': 14,
      'text-font': ['Noto Sans Regular', 'Arial Unicode MS Regular'],
      'text-anchor': 'center',
      'text-allow-overlap': true,
      'icon-allow-overlap': true,
      visibility: 'none',
    },
    paint: { 'text-color': '#ffffff', 'text-opacity': 0.9 },
  })

  // --- Start marker (green dot) ---
  new mapboxgl.Marker({ color: '#00FF88', scale: 0.65 })
    .setLngLat(coords[0])
    .addTo(map)

  // --- End marker (checkered flag) ---
  new mapboxgl.Marker({ element: createCheckeredMarkerEl(), anchor: 'center', scale: 0.65 })
    .setLngLat(coords[coords.length - 1])
    .addTo(map)

  refitTrail(map, activity, map.getContainer().offsetWidth, map.getContainer().offsetHeight)
}

// ---------------------------------------------------------------------------
// Reactive update helpers (safe to call at any time)
// ---------------------------------------------------------------------------

/** Toggle milestone marker visibility */
export function updateMilestoneVisibility(map: mapboxgl.Map, visible: boolean) {
  if (!map.isStyleLoaded()) return
  const v = visible ? 'visible' : 'none'
  try {
    if (map.getLayer('trail-milestone-bg'))
      map.setLayoutProperty('trail-milestone-bg', 'visibility', v)
    if (map.getLayer('trail-milestone-label'))
      map.setLayoutProperty('trail-milestone-label', 'visibility', v)
  } catch { /* not yet loaded */ }
}

/**
 * Switch gradient encoding on/off:
 * – When active, feeds per-segment coloured data into the gradient source
 *   and swaps trail-core (hidden) for trail-gradient-core (shown).
 * – When 'none', restores trail-core and hides the gradient layer.
 */
export function updateGradientLayers(
  map: mapboxgl.Map,
  activity: ActivityData,
  trailStyle: TrailStyle,
  encoding: GradientEncoding,
) {
  if (!map.isStyleLoaded()) return
  const active = encoding !== 'none'
  try {
    if (active) {
      const segments = computeGradientSegments(activity.trackPoints, encoding)
      ;(map.getSource('trail-gradient') as mapboxgl.GeoJSONSource | undefined)
        ?.setData(segments as GeoJSON.GeoJSON)
    }
    if (map.getLayer('trail-gradient-core')) {
      map.setPaintProperty('trail-gradient-core', 'line-width', trailStyle.thickness)
      map.setLayoutProperty('trail-gradient-core', 'visibility', active ? 'visible' : 'none')
    }
    // When gradient is active, hide the solid core line to avoid overlap
    if (map.getLayer('trail-core')) {
      map.setLayoutProperty('trail-core', 'visibility', active ? 'none' : 'visible')
    }
  } catch { /* style not fully loaded */ }
}

/** Re-fits the map viewport to the trail bbox with proportional padding */
export function refitTrail(
  map: mapboxgl.Map,
  activity: ActivityData,
  containerW: number,
  containerH: number,
) {
  const bounds = bbox(activity.geojson)
  const pad = Math.max(20, Math.min(containerW, containerH) * 0.08)
  const aspectRatio = containerH / Math.max(containerW, 1)
  // Tall portrait canvases can push fitBounds over a label-density threshold
  // in the base map style, so cap zoom a little more aggressively there.
  const maxZoom = aspectRatio >= 1.2 ? 11.4 : 12.2
  map.fitBounds(
    [[bounds[0], bounds[1]], [bounds[2], bounds[3]]],
    { padding: pad, duration: 0, maxZoom },
  )
}

/** Updates paint properties of existing trail layers reactively (no source rebuild needed) */
export function updateTrailPaint(map: mapboxgl.Map, trailStyle: TrailStyle) {
  if (!map.isStyleLoaded()) return
  try {
    if (map.getLayer('trail-bloom')) {
      map.setPaintProperty('trail-bloom', 'line-color', trailStyle.color)
      map.setPaintProperty('trail-bloom', 'line-width', trailStyle.thickness * 4)
      map.setPaintProperty('trail-bloom', 'line-opacity', 0.05 * trailStyle.glowIntensity)
      map.setPaintProperty('trail-bloom', 'line-blur', trailStyle.thickness * 2)
    }
    if (map.getLayer('trail-glow')) {
      map.setPaintProperty('trail-glow', 'line-color', trailStyle.color)
      map.setPaintProperty('trail-glow', 'line-width', trailStyle.thickness * 2)
      map.setPaintProperty('trail-glow', 'line-opacity', 0.15 * trailStyle.glowIntensity)
      map.setPaintProperty('trail-glow', 'line-blur', trailStyle.thickness)
    }
    if (map.getLayer('trail-core')) {
      map.setPaintProperty('trail-core', 'line-color', trailStyle.color)
      map.setPaintProperty('trail-core', 'line-width', trailStyle.thickness)
    }
    if (map.getLayer('trail-gradient-core')) {
      map.setPaintProperty('trail-gradient-core', 'line-width', trailStyle.thickness)
    }
  } catch { /* style not ready */ }
}

type AnyLayerLike = {
  type: string
  id: string
  layout?: Record<string, unknown>
  metadata?: Record<string, unknown>
  'source-layer'?: string
  source?: string
}

const labelVisibilitySnapshots = new WeakMap<mapboxgl.Map, Map<string, 'visible' | 'none'>>()

/** Returns true for symbol layers that render text (label words). */
function isTextLabelLayer(layer: AnyLayerLike): boolean {
  if (TRAIL_LAYER_IDS.has(layer.id)) return false
  if (layer.type !== 'symbol') return false
  const tf = layer.layout?.['text-field']
  return tf !== undefined && tf !== '' && tf !== null
}

/**
 * Hide or show all text-label layers in the currently loaded style.
 * Called from style.load (guaranteed fresh layers) and from the manual toggle.
 */
export function updateMapLabels(map: mapboxgl.Map, visible: boolean) {
  if (!map.isStyleLoaded()) return
  try {
    const snapshot = labelVisibilitySnapshots.get(map)
    for (const layer of map.getStyle()?.layers ?? []) {
      if (!isTextLabelLayer(layer as AnyLayerLike)) continue
      const originalVisibility = snapshot?.get(layer.id) ?? 'visible'
      const nextVisibility = visible ? originalVisibility : 'none'
      try { map.setLayoutProperty(layer.id, 'visibility', nextVisibility) } catch { /* skip */ }
    }
  } catch { /* style not fully loaded */ }
}

/** Snapshot the style's original label visibilities so toggle-off/toggle-on is reversible. */
export function snapshotLabelVisibility(map: mapboxgl.Map) {
  if (!map.isStyleLoaded()) return
  try {
    const snapshot = new Map<string, 'visible' | 'none'>()
    for (const layer of map.getStyle()?.layers ?? []) {
      if (!isTextLabelLayer(layer as AnyLayerLike)) continue
      const visibility = layer.layout?.visibility === 'none' ? 'none' : 'visible'
      snapshot.set(layer.id, visibility)
    }
    labelVisibilitySnapshots.set(map, snapshot)
  } catch { /* style not fully loaded */ }
}

/**
 * Sets the opacity of all non-trail base-map layers.
 * Never modifies `visibility` — only adjusts paint opacity — so the style's
 * original layer visibility state (including label-hidden overrides) is kept.
 */
export function updateMapOpacity(map: mapboxgl.Map, opacity: number) {
  if (!map.isStyleLoaded()) return
  try {
    const layers = map.getStyle()?.layers ?? []
    for (const layer of layers) {
      if (TRAIL_LAYER_IDS.has(layer.id)) continue
      try {
        if (layer.type === 'background') {
          map.setPaintProperty(layer.id, 'background-opacity', opacity)
        } else if (layer.type === 'fill') {
          map.setPaintProperty(layer.id, 'fill-opacity', opacity)
        } else if (layer.type === 'line') {
          map.setPaintProperty(layer.id, 'line-opacity', opacity)
        } else if (layer.type === 'symbol') {
          map.setPaintProperty(layer.id, 'text-opacity', opacity)
          map.setPaintProperty(layer.id, 'icon-opacity', opacity)
        } else if (layer.type === 'raster') {
          map.setPaintProperty(layer.id, 'raster-opacity', opacity)
        } else if (layer.type === 'fill-extrusion') {
          map.setPaintProperty(layer.id, 'fill-extrusion-opacity', opacity)
        } else if (layer.type === 'circle') {
          map.setPaintProperty(layer.id, 'circle-opacity', opacity)
        } else if (layer.type === 'heatmap') {
          map.setPaintProperty(layer.id, 'heatmap-opacity', opacity)
        }
      } catch { /* layer may not support this paint property */ }
    }
  } catch { /* style not fully loaded */ }
}
