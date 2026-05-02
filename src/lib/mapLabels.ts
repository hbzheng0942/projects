import type { Map as MapboxMap } from 'mapbox-gl'

type AnyLayerLike = {
  id: string
  type?: string
  layout?: Record<string, unknown>
  'source-layer'?: string
}

const placeVisibilitySnapshots = new WeakMap<MapboxMap, Map<string, 'visible' | 'none'>>()
const ALWAYS_VISIBLE_TEXT_LAYER_IDS = new Set(['trail-milestone-label'])

function getLayerId(layer: AnyLayerLike): string {
  return String(layer.id || '').toLowerCase()
}

function getSourceLayer(layer: AnyLayerLike): string {
  return String(layer['source-layer'] || '').toLowerCase()
}

function hasTextField(layer: AnyLayerLike): boolean {
  if (layer.type !== 'symbol') return false
  const tf = layer.layout?.['text-field']
  return tf !== undefined && tf !== null && tf !== ''
}

function isPlaceLabelLayer(layer: AnyLayerLike): boolean {
  const id = getLayerId(layer)
  const sourceLayer = getSourceLayer(layer)
  return (
    /\b(place|place_label|country|state|settlement|subdivision|locality|neighbourhood|marine)\b/.test(sourceLayer) ||
    /\b(place|country|state|settlement|subdivision|locality|neighbourhood|marine)[-_]?label\b/.test(id)
  )
}

export function snapshotPlaceLabelVisibility(map: MapboxMap) {
  if (!map.isStyleLoaded()) return
  try {
    const snapshot = new Map<string, 'visible' | 'none'>()
    for (const raw of map.getStyle()?.layers ?? []) {
      const layer = raw as AnyLayerLike
      if (!hasTextField(layer)) continue
      if (!isPlaceLabelLayer(layer)) continue
      const visibility = layer.layout?.visibility === 'none' ? 'none' : 'visible'
      snapshot.set(layer.id, visibility)
    }
    placeVisibilitySnapshots.set(map, snapshot)
  } catch {
    // Style can be in transition during style swaps.
  }
}

/**
 * Policy:
 * - road/traffic/transport/POI labels are always hidden in every style
 * - only place labels are controlled by the UI labels switch
 */
export function applyMapLabelPolicy(map: MapboxMap, placeLabelsVisible: boolean) {
  if (!map.isStyleLoaded()) return
  try {
    const snapshot = placeVisibilitySnapshots.get(map)
    for (const raw of map.getStyle()?.layers ?? []) {
      const layer = raw as AnyLayerLike
      if (!hasTextField(layer)) continue

      if (ALWAYS_VISIBLE_TEXT_LAYER_IDS.has(layer.id)) continue

      const nextVisibility = isPlaceLabelLayer(layer)
        ? (placeLabelsVisible ? (snapshot?.get(layer.id) ?? 'visible') : 'none')
        : 'none'
      try { map.setLayoutProperty(layer.id, 'visibility', nextVisibility) } catch { /* skip */ }
    }
  } catch {
    // Style can be in transition during style swaps.
  }
}

export function setMapLabelsVisible(map: MapboxMap, visible: boolean) {
  applyMapLabelPolicy(map, visible)
}
