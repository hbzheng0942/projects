import type { Map as MapboxMap } from 'maplibre-gl'

type AnyLayerLike = {
  id: string
  type?: string
  layout?: Record<string, unknown>
  'source-layer'?: string
}

const placeVisibilitySnapshots = new WeakMap<MapboxMap, Map<string, 'visible' | 'none'>>()
const ALWAYS_VISIBLE_TEXT_LAYER_IDS = new Set(['trail-milestone-label'])
const MAPLIBRE_SETTLEMENT_LABEL_IDS = new Set(['settlement-major-label', 'settlement-region-label', 'settlement-minor-label'])
const MAPLIBRE_ROAD_LABEL_IDS = new Set(['road-labels'])
const MAPLIBRE_HIDDEN_PLACE_LABEL_IDS = new Set(['label-place'])
const MAPLIBRE_SETTLEMENT_LABEL_TEXT_FIELD: unknown[] = [
  'coalesce',
  ['get', 'name_en'],
  ['get', 'name:en'],
  ['get', 'name'],
]
const MAPLIBRE_SETTLEMENT_MAJOR_FONT = ['Noto Sans Bold'] as const
const MAPLIBRE_SETTLEMENT_REGION_FONT = ['Noto Sans Italic'] as const
const MAPLIBRE_SETTLEMENT_MINOR_FONT = ['Noto Sans Italic'] as const
const MAPLIBRE_ROAD_LABEL_TEXT_FIELD: unknown[] = [
  'coalesce',
  ['get', 'name_en'],
  ['get', 'name'],
]
const MAPLIBRE_ROAD_LABEL_FONT = ['Noto Sans Regular'] as const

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

function isMapLibreSettlementLabelLayer(layer: AnyLayerLike): boolean {
  return MAPLIBRE_SETTLEMENT_LABEL_IDS.has(getLayerId(layer))
}

function isAllowedMapLibreLabelLayer(layer: AnyLayerLike): boolean {
  const id = getLayerId(layer)
  if (MAPLIBRE_HIDDEN_PLACE_LABEL_IDS.has(id)) return false
  return MAPLIBRE_ROAD_LABEL_IDS.has(id) || isMapLibreSettlementLabelLayer(layer) || isPlaceLabelLayer(layer)
}

function isOpenFreemapStyle(map: MapboxMap): boolean {
  try {
    const sources = map.getStyle()?.sources ?? {}
    return Object.values(sources).some((src) => {
      if (!src || typeof src !== 'object') return false
      const source = src as { type?: string; url?: string; tiles?: string[] }
      if (source.type !== 'vector') return false
      if (typeof source.url === 'string' && source.url.includes('tiles.openfreemap.org')) return true
      if (Array.isArray(source.tiles) && source.tiles.some((t) => typeof t === 'string' && t.includes('tiles.openfreemap.org'))) {
        return true
      }
      return false
    })
  } catch {
    return false
  }
}

function normalizeMapLibreSettlementLabelLayout(map: MapboxMap, layerId: string) {
  const normalizedId = layerId.toLowerCase()
  try {
    map.setLayoutProperty(layerId, 'text-field', MAPLIBRE_SETTLEMENT_LABEL_TEXT_FIELD as any)
  } catch {
    // skip
  }
  const fontStack = normalizedId.includes('major')
    ? MAPLIBRE_SETTLEMENT_MAJOR_FONT
    : normalizedId.includes('region')
    ? MAPLIBRE_SETTLEMENT_REGION_FONT
    : MAPLIBRE_SETTLEMENT_MINOR_FONT
  try {
    map.setLayoutProperty(layerId, 'text-font', [...fontStack] as any)
  } catch {
    // skip
  }
  if (normalizedId.includes('major')) {
    try { map.setFilter(layerId, ['all', ['in', 'class', 'city'], ['<', 'rank', 8]] as any) } catch { /* skip */ }
    try { map.setLayoutProperty(layerId, 'text-allow-overlap', true as any) } catch { /* skip */ }
    try { map.setLayoutProperty(layerId, 'text-ignore-placement', true as any) } catch { /* skip */ }
  } else if (normalizedId.includes('region')) {
    try { map.setFilter(layerId, ['all', ['in', 'class', 'city'], ['>=', 'rank', 8]] as any) } catch { /* skip */ }
    try { map.setLayoutProperty(layerId, 'text-allow-overlap', true as any) } catch { /* skip */ }
    try { map.setLayoutProperty(layerId, 'text-ignore-placement', true as any) } catch { /* skip */ }
  } else if (normalizedId.includes('minor')) {
    try { map.setFilter(layerId, ['all', ['in', 'class', 'town'], ['<=', 'rank', 16]] as any) } catch { /* skip */ }
  }
}

function normalizeMapLibreRoadLabelLayout(map: MapboxMap, layerId: string) {
  try {
    map.setLayoutProperty(layerId, 'text-field', MAPLIBRE_ROAD_LABEL_TEXT_FIELD as any)
  } catch {
    // skip
  }
  try {
    map.setLayoutProperty(layerId, 'text-font', [...MAPLIBRE_ROAD_LABEL_FONT] as any)
  } catch {
    // skip
  }
}

export function snapshotPlaceLabelVisibility(map: MapboxMap) {
  if (!map.isStyleLoaded()) return
  try {
    const openfreemapStyle = isOpenFreemapStyle(map)
    const snapshot = new Map<string, 'visible' | 'none'>()
    for (const raw of map.getStyle()?.layers ?? []) {
      const layer = raw as AnyLayerLike
      if (!hasTextField(layer)) continue
      if (openfreemapStyle) {
        if (!isAllowedMapLibreLabelLayer(layer)) continue
      } else if (!isPlaceLabelLayer(layer)) continue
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
 * - road/traffic/transport/POI labels are hidden by default
 * - OpenFreeMap(MapLibre) styles: settlement major/region/minor and allowed road labels are controlled by the UI switch
 * - other styles: place labels are controlled by the UI switch
 */
export function applyMapLabelPolicy(map: MapboxMap, placeLabelsVisible: boolean) {
  if (!map.isStyleLoaded()) return
  try {
    const openfreemapStyle = isOpenFreemapStyle(map)
    const snapshot = placeVisibilitySnapshots.get(map)
    for (const raw of map.getStyle()?.layers ?? []) {
      const layer = raw as AnyLayerLike
      if (!hasTextField(layer)) continue

      if (ALWAYS_VISIBLE_TEXT_LAYER_IDS.has(layer.id)) continue

      let nextVisibility: 'visible' | 'none' = 'none'
      if (openfreemapStyle) {
        if (isAllowedMapLibreLabelLayer(layer)) {
          // OpenFreeMap styles can receive early styledata mutations before snapshot.
          // When label toggle is on, force visible for allowed place labels.
          nextVisibility = placeLabelsVisible ? 'visible' : 'none'
          if (nextVisibility === 'visible' && isMapLibreSettlementLabelLayer(layer)) {
            normalizeMapLibreSettlementLabelLayout(map, layer.id)
          } else if (nextVisibility === 'visible' && MAPLIBRE_ROAD_LABEL_IDS.has(getLayerId(layer))) {
            normalizeMapLibreRoadLabelLayout(map, layer.id)
          }
        } else {
          nextVisibility = 'none'
        }
      } else {
        nextVisibility = isPlaceLabelLayer(layer)
          ? (placeLabelsVisible ? (snapshot?.get(layer.id) ?? 'visible') : 'none')
          : 'none'
      }
      try { map.setLayoutProperty(layer.id, 'visibility', nextVisibility) } catch { /* skip */ }
    }
  } catch {
    // Style can be in transition during style swaps.
  }
}

export function setMapLabelsVisible(map: MapboxMap, visible: boolean) {
  applyMapLabelPolicy(map, visible)
}
