import { useEffect, useRef, useState } from 'react'
import mapboxgl from '../../../lib/maplibre'
import { useStore } from '../../../store'
import { MAP_STYLES } from '../../../lib/constants'
import {
  addMultiTrailLayers,
  refitMultiTrails,
  updateMultiTrailData,
  updateMultiTrailPaint,
  type MultiTrailContext,
} from './multiTrailLayers'
import { updateMapLabels, snapshotLabelVisibility } from './trailLayers'
import type { ActivityRecord } from '../../../types/activitySet'
import { computeUnionBounds } from '../../../lib/activitySetAggregates'

interface MultiMapWidgetProps {
  px: { x: number; y: number; w: number; h: number }
  /** Slot id used to register the map instance for export compositing. */
  slotId: string
  /** Override the activities to render. Defaults to the full active set. */
  activities?: ActivityRecord[]
  activeIds?: string[]
}

export function MultiMapWidget({ px, slotId, activities, activeIds }: MultiMapWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const prevStyleRef = useRef<string>('')
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const labelApplyRafRef = useRef<number | null>(null)
  const labelSnapshotReadyRef = useRef(false)
  const [mapVisible, setMapVisible] = useState(true)
  const canRenderMap = true
  // Stable ref always holds the latest context so async handlers (style.load)
  // don't capture stale closure values.
  const ctxRef = useRef<MultiTrailContext | null>(null)

  const activitySet = useStore((s) => s.activitySet)
  const mapStyle = useStore((s) => s.mapStyle)
  const trailStyle = useStore((s) => s.trailStyle)
  const trailColorMode = useStore((s) => s.trailColorMode)
  const mapOpacity = useStore((s) => s.mapOpacity)
  const mapLabels = useStore((s) => s.mapLabels)
  const registerMultiMapInstance = useStore((s) => s.registerMultiMapInstance)

  const effectiveActivities = activities ?? activitySet?.activities ?? []
  const effectiveActiveIds = activeIds ?? activitySet?.activeIds ?? []

  // Keep ctxRef always current so event handlers pick up latest values.
  const currentCtx: MultiTrailContext = {
    activities: effectiveActivities,
    activeIds: effectiveActiveIds,
    trailStyle,
    colorMode: trailColorMode,
  }
  ctxRef.current = currentCtx

  // Initialise map once (independent of source data)
  useEffect(() => {
    if (!canRenderMap) {
      setMapVisible(true)
      registerMultiMapInstance(slotId, null)
      return
    }
    if (!containerRef.current) return
    if (mapRef.current) return

    const styleUrl = MAP_STYLES[mapStyle].url
    prevStyleRef.current = styleUrl

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: styleUrl,
      center: [0, 20],
      zoom: 1,
      canvasContextAttributes: { preserveDrawingBuffer: true },
      attributionControl: false,
      logoPosition: 'bottom-right',
    })

    map.on('error', (e) => console.error('[Map render error]', e.error?.message ?? e))

    map.on('click', (e) => {
      const layers = ['multi-core', 'multi-glow', 'multi-bloom'].filter((id) => map.getLayer(id))
      if (layers.length === 0) return
      const features = map.queryRenderedFeatures(e.point, { layers })
      const activityId = features.find((feature) => typeof feature.properties?.id === 'string')
        ?.properties?.id as string | undefined
      if (activityId) useStore.getState().setSelectedActivityId(activityId)
    })

    map.on('mousemove', (e) => {
      const layers = ['multi-core', 'multi-glow', 'multi-bloom'].filter((id) => map.getLayer(id))
      const hit = layers.length > 0 && map.queryRenderedFeatures(e.point, { layers }).length > 0
      map.getCanvas().style.cursor = hit ? 'pointer' : ''
    })

    map.on('mouseleave', () => {
      map.getCanvas().style.cursor = ''
    })

    const scheduleApplyLabels = () => {
      if (!labelSnapshotReadyRef.current) return
      if (labelApplyRafRef.current != null) return
      labelApplyRafRef.current = requestAnimationFrame(() => {
        labelApplyRafRef.current = null
        const latest = useStore.getState()
        updateMapLabels(map, latest.mapLabels)
      })
    }

    // Use ctxRef so this always gets the current context, not the stale closure.
    map.on('style.load', () => {
      map.resize()
      snapshotLabelVisibility(map)
      labelSnapshotReadyRef.current = true
      if (ctxRef.current) addMultiTrailLayers(map, ctxRef.current)
      const s = useStore.getState()
      updateMapLabels(map, s.mapLabels)
      // Some hosted styles finalize/import text layers after style.load.
      map.once('idle', () => {
        scheduleApplyLabels()
      })
    })
    // Re-apply on styledata to suppress any late-added text layers before they stick.
    map.on('styledata', () => {
      scheduleApplyLabels()
    })
    map.once('load', () => {
      map.resize()
      const latest = useStore.getState()
      updateMapLabels(map, latest.mapLabels)
      setMapVisible(true)
      const ctx = ctxRef.current
      if (!ctx) return
      const bounds = computeUnionBounds(ctx.activities, ctx.activeIds)
      if (bounds) {
        refitMultiTrails(
          map,
          bounds,
          map.getContainer().offsetWidth,
          map.getContainer().offsetHeight,
        )
      }
    })

    mapRef.current = map
    registerMultiMapInstance(slotId, map)

    return () => {
      if (labelApplyRafRef.current != null) {
        cancelAnimationFrame(labelApplyRafRef.current)
        labelApplyRafRef.current = null
      }
      map.remove()
      mapRef.current = null
      registerMultiMapInstance(slotId, null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canRenderMap, registerMultiMapInstance, slotId])

  // React to mapStyle changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const newUrl = MAP_STYLES[mapStyle].url
    if (newUrl === prevStyleRef.current) return
    labelSnapshotReadyRef.current = false
    prevStyleRef.current = newUrl
    // diff:false forces full reload so style.load always fires reliably.
    map.setStyle(newUrl, { diff: false } as any)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapStyle])

  // React to trail data changes (active toggles, activities list, color mode)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const ctx = ctxRef.current!
    updateMultiTrailData(map, ctx)
    updateMultiTrailPaint(map, ctx)
    // Refit after data change so viewport matches active set
    const bounds = computeUnionBounds(ctx.activities, ctx.activeIds)
    if (bounds) {
      refitMultiTrails(
        map,
        bounds,
        map.getContainer().offsetWidth,
        map.getContainer().offsetHeight,
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveActiveIds.join(','), effectiveActivities.length, trailColorMode])

  // React to trailStyle (thickness / glow / color) changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const ctx = ctxRef.current!
    updateMultiTrailData(map, ctx) // color depends on style in uniform/heatmap
    updateMultiTrailPaint(map, ctx)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trailStyle.color, trailStyle.thickness, trailStyle.glowIntensity])

  // React to map labels toggle
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    updateMapLabels(map, mapLabels)
  }, [mapLabels])

  // Resize on rect change
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const id = requestAnimationFrame(() => {
      map.resize()
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current)
      resizeTimerRef.current = setTimeout(() => {
        const ctx = ctxRef.current
        if (!ctx) return
        const bounds = computeUnionBounds(ctx.activities, ctx.activeIds)
        if (bounds) {
          refitMultiTrails(
            map,
            bounds,
            map.getContainer().offsetWidth,
            map.getContainer().offsetHeight,
          )
        }
      }, 100)
    })
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [px.w, px.h])

  return (
    <div
      className="absolute overflow-hidden rounded-[12px]"
      style={{ left: px.x, top: px.y, width: px.w, height: px.h, opacity: mapOpacity }}
    >
      {canRenderMap ? (
        <div
          ref={containerRef}
          className="w-full h-full"
          style={{ opacity: mapVisible ? 1 : 0 }}
        />
      ) : (
        <div className="w-full h-full bg-surface-container-highest/50 border border-white/10 flex items-center justify-center">
          <span className="text-[10px] font-headline text-on-surface-variant uppercase tracking-wider">Map unavailable</span>
        </div>
      )}
    </div>
  )
}
