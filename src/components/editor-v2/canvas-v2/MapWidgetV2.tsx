import { useEffect, useRef } from 'react'
import mapboxgl from '../../../lib/mapbox'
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

    map.on('style.load', () => {
      const s = useStore.getState()
      // Snapshot must happen first, before any visibility mutations.
      snapshotLabelVisibility(map)
      addTrailLayers(map, activity, s.trailStyle)
      updateMilestoneVisibility(map, s.kmMarkers)
      if (s.gradientEncoding !== 'none') {
        updateGradientLayers(map, activity, s.trailStyle, s.gradientEncoding)
      }
      updateMapOpacity(map, s.mapOpacity)
      if (!s.mapLabels) updateMapLabels(map, false)
    })
    map.once('load', () => {
      map.resize()
      refitTrail(map, activity, map.getContainer().offsetWidth, map.getContainer().offsetHeight)
    })

    mapRef.current = map
    setMapInstance(map)

    return () => {
      map.remove()
      mapRef.current = null
      setMapInstance(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity])

  // React to mapStyle changes
  useEffect(() => {
    const map = mapRef.current
    if (!map || !activity) return
    const newUrl = MAP_STYLES[mapStyle].url
    if (newUrl === prevStyleRef.current) return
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
      <div ref={containerRef} className="w-full h-full" />
    </div>
  )
}
