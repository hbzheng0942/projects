import { useEffect, useRef, useState } from 'react'
import mapboxgl from '../../lib/maplibre'
import { useFileUpload } from '../../hooks/useFileUpload'
import { MAP_STYLES } from '../../lib/constants'
import { useStore } from '../../store'
import type { ActivityData } from '../../types/activity'
import type { StylePresetId } from '../../templates/types'
import type { MapStyleId } from '../../types/canvas'
import { refitTrail } from '../editor-v2/canvas-v2/trailLayers'
import { STYLE_PRESETS } from '../../templates/presets'
import { getPresetThumbnailBackground } from '../../templates/presetThumbnailBackground'
import { resolveStylePreset } from '../../templates/resolveStylePreset'

// Internal map renders at this fixed size (matches a 1:1 canvas) then scales down via CSS.
const MAP_INTERNAL_SIZE = 600

const PRESET_IDS: StylePresetId[] = ['midnight', 'decimal', 'paper', 'neon-grid', 'blueprint-grid', 'bumblebee']

const PRESET_CONFIGS: {
  id: StylePresetId
  name: string
  mapStyle: MapStyleId
  trailColor: string
  thickness: number
  glowIntensity: number
  bg: string
  accentColor: string
}[] = PRESET_IDS.map((id) => {
  const p = STYLE_PRESETS[id]
  const resolved = resolveStylePreset(p, 'single')
  const bg = getPresetThumbnailBackground(p)
  return {
    id,
    name: p.name.toUpperCase(),
    mapStyle: resolved.mapStyle,
    trailColor: resolved.trail.color,
    thickness: resolved.trail.thickness,
    glowIntensity: resolved.trail.glowIntensity,
    bg,
    accentColor: p.typography.primaryColor,
  }
})

interface MiniMapProps {
  activity: ActivityData
  config: (typeof PRESET_CONFIGS)[number]
  instanceId: string
}

function MiniMap({ activity, config, instanceId }: MiniMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const mapInnerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [scale, setScale] = useState(1)

  // Measure the card container and compute the CSS scale to shrink MAP_INTERNAL_SIZE down to it.
  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width
      if (w > 0) setScale(w / MAP_INTERNAL_SIZE)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const inner = mapInnerRef.current
    if (!inner) return
    inner.innerHTML = ''

    let map: mapboxgl.Map
    try {
      map = new mapboxgl.Map({
        container: inner,
        style: MAP_STYLES[config.mapStyle].url,
        center: activity.geojson.geometry.coordinates[0] as [number, number],
        zoom: 10,
        canvasContextAttributes: { preserveDrawingBuffer: true },
        attributionControl: false,
        interactive: false,
        antialias: true,
        fadeDuration: 0,
        pixelRatio: Math.max(2, Math.min(3, window.devicePixelRatio || 1)),
      } as any)
    } catch (err) {
      console.warn('[PresetCards] map preview disabled:', err)
      setLoaded(true)
      return
    }

    map.on('style.load', () => {
      for (const layer of map.getStyle().layers ?? []) {
        if (layer.type !== 'symbol') continue
        try { map.setLayoutProperty(layer.id, 'visibility', 'none') } catch { /* ignored */ }
      }

      if (map.getSource('trail-' + instanceId)) return
      map.addSource('trail-' + instanceId, { type: 'geojson', data: activity.geojson })

      if (config.glowIntensity > 0) {
        map.addLayer({
          id: 'trail-bloom-' + instanceId,
          type: 'line',
          source: 'trail-' + instanceId,
          paint: {
            'line-color': config.trailColor,
            'line-width': config.thickness * 4,
            'line-opacity': 0.04 * config.glowIntensity,
            'line-blur': config.thickness * 3,
          },
          layout: { 'line-cap': 'round', 'line-join': 'round' },
        })
        map.addLayer({
          id: 'trail-glow-' + instanceId,
          type: 'line',
          source: 'trail-' + instanceId,
          paint: {
            'line-color': config.trailColor,
            'line-width': config.thickness * 2.5,
            'line-opacity': 0.18 * config.glowIntensity,
            'line-blur': config.thickness * 1.5,
          },
          layout: { 'line-cap': 'round', 'line-join': 'round' },
        })
      }

      map.addLayer({
        id: 'trail-core-' + instanceId,
        type: 'line',
        source: 'trail-' + instanceId,
        paint: {
          'line-color': config.trailColor,
          'line-width': config.thickness,
          'line-opacity': 1,
        },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      })

      map.resize()
      map.once('idle', () => {
        refitTrail(map, activity, MAP_INTERNAL_SIZE, MAP_INTERNAL_SIZE)
        setLoaded(true)
      })
    })

    mapRef.current = map
    return () => { map.remove(); mapRef.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity, config.mapStyle, config.glowIntensity, config.thickness, config.trailColor, instanceId])

  return (
    // Outer wrapper fills the card slot and clips the scaled-down map.
    <div ref={wrapperRef} className="relative w-full h-full overflow-hidden">
      {/* Fixed-size inner div rendered at MAP_INTERNAL_SIZE, scaled down to card size. */}
      <div
        style={{
          width: MAP_INTERNAL_SIZE,
          height: MAP_INTERNAL_SIZE,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.6s ease',
        }}
      >
        <div ref={mapInnerRef} style={{ width: '100%', height: '100%' }} />
      </div>
      {!loaded && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: config.bg }}
        >
          <div
            className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: `${config.accentColor}60`, borderTopColor: 'transparent' }}
          />
        </div>
      )}
    </div>
  )
}

interface PresetCardsProps {
  onSuccess?: () => void
}

export function PresetCards({ onSuccess }: PresetCardsProps = {}) {
  const { handleFile } = useFileUpload({ source: 'preset_card' })
  const setStylePreset = useStore((s) => s.setStylePreset)
  const setMapLabels = useStore((s) => s.setMapLabels)
  const [activity, setActivity] = useState<ActivityData | null>(null)
  const [loadingActivity, setLoadingActivity] = useState(true)

  const handlePresetClick = (presetId: StylePresetId) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.gpx,.fit,.tcx,.kml'
    input.onchange = async (e) => {
      const files = Array.from((e.target as HTMLInputElement).files ?? [])
      if (files.length === 0) return
      await handleFile(files[0])
      // setActivity in the store resets stylePresetId to 'midnight';
      // override it now so the editor opens with the chosen preset.
      setStylePreset(presetId)
      setMapLabels(false)
      onSuccess?.()
    }
    input.click()
  }

  useEffect(() => {
    async function fetchSample() {
      try {
        const resp = await fetch('/sample-data/sample.fit', { cache: 'no-store' })
        const buf = await resp.arrayBuffer()
        const blob = new Blob([buf], { type: 'application/octet-stream' })
        const file = new File([blob], 'sample.fit', { type: 'application/octet-stream' })
        const { parseFIT } = await import('../../parsers/fit')
        const data = await parseFIT(buf, 'sample.fit')
        setActivity(data)
        // Store the file for later when user clicks a card
        ;(window as any).__sampleFitFile = file
      } catch (err) {
        console.error('Failed to load sample FIT:', err)
        // Fallback to GPX
        try {
          const resp = await fetch('/sample-data/sample-ride.gpx', { cache: 'no-store' })
          const text = await resp.text()
          const blob = new Blob([text], { type: 'application/gpx+xml' })
          const file = new File([blob], 'sample-ride.gpx', { type: 'application/gpx+xml' })
          const { parseGPX } = await import('../../parsers/gpx')
          const data = parseGPX(text, 'sample-ride.gpx')
          setActivity(data)
          ;(window as any).__sampleFitFile = file
        } catch (e) {
          console.error('Fallback GPX also failed:', e)
        }
      } finally {
        setLoadingActivity(false)
      }
    }
    fetchSample()
  }, [])


  return (
    <div className="w-full">
      <div className="flex justify-between items-end mb-10">
        <div>
          <h2 className="font-headline text-xl font-bold text-on-surface">PRESET STYLES</h2>
          <p className="text-on-surface-variant text-sm mt-1">Click to try with sample data</p>
        </div>
        <div className="flex gap-2">
          <div className="h-1 w-8 bg-primary" />
          <div className="h-1 w-4 bg-surface-container-highest" />
          <div className="h-1 w-4 bg-surface-container-highest" />
          <div className="h-1 w-4 bg-surface-container-highest" />
          <div className="h-1 w-4 bg-surface-container-highest" />
          <div className="h-1 w-4 bg-surface-container-highest" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PRESET_CONFIGS.map((config) => (
          <button
            key={config.id}
            onClick={() => handlePresetClick(config.id)}
            className="group relative overflow-hidden rounded-xl bg-surface-container-low p-3 transition-all hover:translate-y-[-4px] text-left"
          >
            <div
              className="aspect-square w-full rounded-lg relative overflow-hidden border border-white/5"
              style={{ background: config.bg }}
            >
              {activity ? (
                <MiniMap
                  activity={activity}
                  config={config}
                  instanceId={`preset-${config.id}`}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  {loadingActivity && (
                    <div
                      className="w-8 h-8 rounded-full border-2 animate-spin"
                      style={{ borderColor: `${config.accentColor}40`, borderTopColor: config.accentColor }}
                    />
                  )}
                </div>
              )}

              <div className="absolute bottom-3 right-3 flex flex-col items-end z-10 pointer-events-none">
                <span
                  className="font-headline text-[10px] uppercase tracking-widest"
                  style={{ color: config.id === 'paper' ? '#55555580' : 'rgba(255,255,255,0.4)' }}
                >
                  Style
                </span>
                <span
                  className="font-headline text-sm font-bold"
                  style={{ color: config.accentColor }}
                >
                  {config.name}
                </span>
              </div>

              {/* Hover overlay */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none"
                style={{ background: `${config.bg}cc` }}>
                <span
                  className="font-headline text-xs font-bold px-4 py-2 rounded-full border"
                  style={{ color: config.accentColor, borderColor: `${config.accentColor}60` }}
                >
                  TRY THIS STYLE
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
