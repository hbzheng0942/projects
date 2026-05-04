import { useEffect, useRef, useState } from 'react'
import mapboxgl, { mapboxTokenConfigured } from '../../../lib/mapbox'
import { useStore } from '../../../store'
import { MAP_STYLES } from '../../../lib/constants'
import {
  addTrailLayers,
  updateTrailPaint,
  updateMilestoneVisibility,
  updateGradientLayers,
  refitTrail,
  updateMapOpacity,
  updateMapLabels,
  snapshotLabelVisibility,
} from './trailLayers'
interface MapWidgetV2Props {
  px: { x: number; y: number; w: number; h: number }
}

export function MapWidgetV2({ px }: MapWidgetV2Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const prevStyleRef = useRef<string>('')
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const labelApplyRafRef = useRef<number | null>(null)
  const labelSnapshotReadyRef = useRef(false)
  const [mapVisible, setMapVisible] = useState(true)
  const canRenderMap = mapboxTokenConfigured

  const activity = useStore((s) => s.activity)
  const mapStyle = useStore((s) => s.mapStyle)
  const trailStyle = useStore((s) => s.trailStyle)
  const mapOpacity = useStore((s) => s.mapOpacity)
  const mapLabels = useStore((s) => s.mapLabels)
  const kmMarkers = useStore((s) => s.kmMarkers)
  const gradientEncoding = useStore((s) => s.gradientEncoding)
  const setMapInstance = useStore((s) => s.setMapInstance)

  // Initialise map once per activity
  useEffect(() => {
    if (!canRenderMap) {
      setMapVisible(true)
      setMapInstance(null)
      return
    }
    if (!containerRef.current || !activity) return
    if (mapRef.current) {
      mapRef.current.remove()
      mapRef.current = null
    }

    const styleUrl = MAP_STYLES[mapStyle].url
    prevStyleRef.current = styleUrl

    const firstCoord = activity.geojson.geometry.coordinates[0] as [number, number]
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: styleUrl,
      center: firstCoord,
      zoom: 12,
      preserveDrawingBuffer: true,
      attributionControl: false,
      logoPosition: 'bottom-right',
    })

    map.on('error', (e) => console.error('[Mapbox error]', e.error?.message ?? e))

    const scheduleApplyLabels = () => {
      if (!labelSnapshotReadyRef.current) return
      if (labelApplyRafRef.current != null) return
      labelApplyRafRef.current = requestAnimationFrame(() => {
        labelApplyRafRef.current = null
        const latest = useStore.getState()
        updateMapLabels(map, latest.mapLabels)
      })
    }

    map.on('style.load', () => {
      const s = useStore.getState()
      map.resize()
      // Snapshot must happen first, before any visibility mutations.
      snapshotLabelVisibility(map)
      labelSnapshotReadyRef.current = true
      addTrailLayers(map, activity, s.trailStyle, s.mapStyle)
      updateMilestoneVisibility(map, s.kmMarkers)
      if (s.gradientEncoding !== 'none') {
        updateGradientLayers(map, activity, s.trailStyle, s.gradientEncoding)
      }
      updateMapOpacity(map, s.mapOpacity)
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
      refitTrail(map, activity, map.getContainer().offsetWidth, map.getContainer().offsetHeight)
      const latest = useStore.getState()
      updateMapLabels(map, latest.mapLabels)
      setMapVisible(true)
    })

    mapRef.current = map
    setMapInstance(map)

    return () => {
      if (labelApplyRafRef.current != null) {
        cancelAnimationFrame(labelApplyRafRef.current)
        labelApplyRafRef.current = null
      }
      map.remove()
      mapRef.current = null
      setMapInstance(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity, canRenderMap])

  // React to mapStyle changes
  useEffect(() => {
    const map = mapRef.current
    if (!map || !activity) return
    const newUrl = MAP_STYLES[mapStyle].url
    if (newUrl === prevStyleRef.current) return
    labelSnapshotReadyRef.current = false
    prevStyleRef.current = newUrl
    // diff:false forces a full style reload so style.load always fires.
    // style.load handler re-applies labels, opacity, trail layers, etc.
    map.setStyle(newUrl, { diff: false } as any)
  }, [mapStyle, activity])

  // React to trailStyle changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    updateTrailPaint(map, trailStyle)
  }, [trailStyle])

  // React to mapOpacity changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    updateMapOpacity(map, mapOpacity)
  }, [mapOpacity])

  // React to map labels toggle
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    updateMapLabels(map, mapLabels)
  }, [mapLabels])

  // React to km-marker toggle
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    updateMilestoneVisibility(map, kmMarkers)
  }, [kmMarkers])

  // React to gradient encoding changes
  useEffect(() => {
    const map = mapRef.current
    if (!map || !activity) return
    const s = useStore.getState()
    updateGradientLayers(map, activity, s.trailStyle, gradientEncoding)
  }, [gradientEncoding, activity])

  // Resize + refit whenever the slot rect changes
  useEffect(() => {
    const map = mapRef.current
    if (!map || !activity) return
    const id = requestAnimationFrame(() => {
      map.resize()
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current)
      resizeTimerRef.current = setTimeout(() => {
        refitTrail(map, activity, map.getContainer().offsetWidth, map.getContainer().offsetHeight)
      }, 100)
    })
    return () => cancelAnimationFrame(id)
  }, [px.w, px.h, activity])

  return (
    <div
      className="absolute overflow-hidden rounded-[12px]"
      style={{ left: px.x, top: px.y, width: px.w, height: px.h }}
    >
      {canRenderMap ? (
        <div
          ref={containerRef}
          className="w-full h-full"
          style={{ opacity: mapVisible ? 1 : 0 }}
        />
      ) : (
        <div className="w-full h-full bg-surface-container-highest/50 border border-white/10 flex items-center justify-center">
          <span className="text-[10px] font-headline text-on-surface-variant uppercase tracking-wider">
            Map Token Missing
          </span>
        </div>
      )}
    </div>
  )
}
