import { useEffect, useRef, useState } from 'react'
import mapboxgl from '../../lib/mapbox'
import bbox from '@turf/bbox'
import { useFileUpload } from '../../hooks/useFileUpload'
import { MAP_STYLES } from '../../lib/constants'
import { useStore } from '../../store'
import type { ActivityData } from '../../types/activity'
import type { StylePresetId } from '../../templates/types'
import type { MapStyleId } from '../../types/canvas'

const PRESET_CONFIGS: {
  id: StylePresetId
  name: string
  mapStyle: MapStyleId
  trailColor: string
  thickness: number
  glowIntensity: number
  bg: string
  accentColor: string
}[] = [
  {
    id: 'midnight',
    name: 'MIDNIGHT',
    mapStyle: 'noir',
    trailColor: '#00FF88',
    thickness: 3,
    glowIntensity: 3.5,
    bg: '#0a0a0f',
    accentColor: '#00FF88',
  },
  {
    id: 'sunrise',
    name: 'SUNRISE',
    mapStyle: 'outdoors',
    trailColor: '#F59E0B',
    thickness: 3,
    glowIntensity: 2,
    bg: '#16120a',
    accentColor: '#F59E0B',
  },
  {
    id: 'moonlight',
    name: 'MOONLIGHT',
    mapStyle: 'moonlight',
    trailColor: '#8BE9FD',
    thickness: 3,
    glowIntensity: 2.5,
    bg: '#0B1020',
    accentColor: '#8BE9FD',
  },
  {
    id: 'neon',
    name: 'NEON',
    mapStyle: 'dark',
    trailColor: '#E8FF65',
    thickness: 3,
    glowIntensity: 3,
    bg: '#0A0A10',
    accentColor: '#E8FF65',
  },
  {
    id: 'decimal',
    name: 'DECIMAL',
    mapStyle: 'decimal',
    trailColor: '#FFFFFF',
    thickness: 3,
    glowIntensity: 2,
    bg: '#101014',
    accentColor: '#FFFFFF',
  },
  {
    id: 'paper',
    name: 'PAPER MAP',
    mapStyle: 'monochrome',
    trailColor: '#111111',
    thickness: 3,
    glowIntensity: 0,
    bg: '#F5F3EE',
    accentColor: '#111111',
  },
]

interface MiniMapProps {
  activity: ActivityData
  config: (typeof PRESET_CONFIGS)[number]
  instanceId: string
}

function MiniMap({ activity, config, instanceId }: MiniMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [loaded, setLoaded] = useState(false)
  const canRenderMap = true

  useEffect(() => {
    if (!canRenderMap) {
      setLoaded(true)
      return
    }
    if (!containerRef.current) return
    containerRef.current.innerHTML = ''

    let map: mapboxgl.Map
    try {
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: MAP_STYLES[config.mapStyle].url,
        center: activity.geojson.geometry.coordinates[0] as [number, number],
        zoom: 10,
        preserveDrawingBuffer: true,
        attributionControl: false,
        interactive: false,
      })
    } catch (err) {
      console.warn('[PresetCards] map preview disabled:', err)
      if (containerRef.current) containerRef.current.innerHTML = ''
      setLoaded(true)
      return
    }

    map.on('style.load', () => {
      for (const layer of map.getStyle().layers ?? []) {
        if (layer.type !== 'symbol') continue
        try {
          map.setLayoutProperty(layer.id, 'visibility', 'none')
        } catch {
          // ignored: non-toggleable symbol layers
        }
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
            'line-width': config.thickness * 6,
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

      const bounds = bbox(activity.geojson)
      const w = containerRef.current?.offsetWidth ?? 300
      const h = containerRef.current?.offsetHeight ?? 300
      const pad = Math.max(16, Math.min(w, h) * 0.1)
      map.fitBounds(
        [[bounds[0], bounds[1]], [bounds[2], bounds[3]]],
        { padding: pad, duration: 0 },
      )

      setLoaded(true)
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity, canRenderMap, config.mapStyle, config.glowIntensity, config.thickness, config.trailColor, instanceId])

  return (
    <div className="relative w-full h-full">
      {canRenderMap ? (
        <div
          ref={containerRef}
          className="w-full h-full"
          style={{ opacity: loaded ? 1 : 0, transition: 'opacity 0.6s ease' }}
        />
      ) : (
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline
            points="8,76 20,72 32,67 46,58 60,52 74,38 86,24 92,14"
            fill="none"
            stroke={config.trailColor}
            strokeWidth={Math.max(1.8, config.thickness * 0.85)}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.9}
          />
        </svg>
      )}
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
  const { handleFile } = useFileUpload()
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
        const resp = await fetch('/sample-data/sample.fit')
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
          const resp = await fetch('/sample-data/sample-ride.gpx')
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
