import { useStore } from '../../../store'
import { MAP_STYLES, MAPBOX_TOKEN } from '../../../lib/constants'
import type { MapStyleId } from '../../../types/canvas'

const MAP_STYLE_ORDER: MapStyleId[] = [
  'noir','dark-matter', 'satellite', 'monochrome', 'outdoors',
  'blueprint', 'moonlight', 'decimal', 'odyssey', 
]

// Shorter display names for the grid cards
const SHORT_NAMES: Record<MapStyleId, string> = {
  noir: 'Noir',
  'dark-matter': 'Dark',
  satellite: 'Satellite',
  monochrome: 'Mono',
  outdoors: 'Outdoors',
  blueprint: 'Blueprint',
  moonlight: 'Moonlight',
  decimal: 'Decimal',
  odyssey: 'Odyssey',
}

// Styles backed by local JSON files have no hosted style ID, so we point their
// thumbnail at a visually similar Mapbox-hosted style instead.
const THUMBNAIL_STYLE_OVERRIDES: Partial<Record<MapStyleId, string>> = {
  noir: 'mapbox/dark-v11',
}

function getThumbnailUrl(styleId: MapStyleId): string {
  // Zoom 4 over central Europe — low enough that no text labels are rendered
  // by the tile data, while still showing a clear land/water/road colour palette.
  const lon = 10.0
  const lat = 48.0
  const zoom = 4
  const w = 200
  const h = 140

  const override = THUMBNAIL_STYLE_OVERRIDES[styleId]
  let stylePath: string
  if (override) {
    stylePath = override
  } else {
    const match = MAP_STYLES[styleId].url.match(/mapbox:\/\/styles\/(.+)/)
    if (!match) return ''
    stylePath = match[1]
  }
  return `https://api.mapbox.com/styles/v1/${stylePath}/static/${lon},${lat},${zoom}/${w}x${h}?access_token=${MAPBOX_TOKEN}`
}

export function MapStyleSection() {
  const mapStyle = useStore((s) => s.mapStyle)
  const mapOpacity = useStore((s) => s.mapOpacity)
  const mapLabels = useStore((s) => s.mapLabels)
  const setMapStyle = useStore((s) => s.setMapStyle)
  const setMapOpacity = useStore((s) => s.setMapOpacity)
  const setMapLabels = useStore((s) => s.setMapLabels)

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
          Map Style
        </label>
        <button
          onClick={() => setMapLabels(!mapLabels)}
          title={mapLabels ? 'Hide labels' : 'Show labels'}
          className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-headline font-bold uppercase tracking-wide transition-colors ${
            mapLabels
              ? 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
              : 'bg-primary/15 text-primary hover:bg-primary/25'
          }`}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 11 }}>
            {mapLabels ? 'label' : 'label_off'}
          </span>
          Labels
        </button>
      </div>

      {/* 3-column grid, show ~2 rows before scrolling */}
      <div className="grid grid-cols-3 gap-1.5 max-h-[175px] overflow-y-auto pr-0.5">
        {MAP_STYLE_ORDER.map((id) => {
          const isSelected = mapStyle === id
          const thumbUrl = getThumbnailUrl(id)
          return (
            <button
              key={id}
              onClick={() => setMapStyle(id)}
              title={MAP_STYLES[id].label}
              className={`relative rounded-lg overflow-hidden transition-all flex flex-col ${
                isSelected ? 'ring-2 ring-primary' : 'ring-1 ring-white/5 hover:ring-white/20'
              }`}
            >
              {/* Thumbnail */}
              <div className="aspect-[5/4] w-full bg-surface-container-high">
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt={SHORT_NAMES[id]}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full bg-surface-container-highest" />
                )}
              </div>
              {/* Label bar */}
              <div className="px-1 py-1 bg-surface-container flex items-center justify-between gap-0.5">
                <span className="text-[9px] font-headline font-bold text-on-surface uppercase tracking-wide truncate">
                  {SHORT_NAMES[id]}
                </span>
                {isSelected && (
                  <span className="material-symbols-outlined text-primary shrink-0" style={{ fontSize: 11 }}>
                    check_circle
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {/* Map Opacity */}
      <div className="space-y-1 pt-1">
        <div className="grid grid-cols-[100px_40px_minmax(0,1fr)] items-center gap-3 text-[10px] font-headline text-on-surface-variant">
          <span>Map Opacity</span>
          <span className="font-bold text-on-surface">{Math.round(mapOpacity * 100)}%</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={mapOpacity}
            onChange={(e) => setMapOpacity(Number(e.target.value))}
            className="w-full h-1 bg-surface-container-highest accent-primary rounded-full appearance-none cursor-pointer"
          />
        </div>
      </div>
    </section>
  )
}
