import { useEffect, useRef, useState } from 'react'
import mapboxgl from '../../../lib/maplibre'
import { useStore } from '../../../store'
import { MAP_STYLES } from '../../../lib/constants'
import type { MapStyleId } from '../../../types/canvas'
import { ProGate } from '../../auth/ProGate'
import { PRO_ONLY_MAP_STYLES } from '../../../lib/permissions'
import { setMapLabelsVisible, snapshotPlaceLabelVisibility } from '../../../lib/mapLabels'

export const MAP_STYLE_ORDER: MapStyleId[] = [
  'noir',
  'decimal',
  'neon',
  'monochrome',
  'moonlight',
  'lavender',
  'blueprint',
  'sepia-antique',
  'noir-signal',
  'outdoors',
  'whiteprint',
  'blackprint',
  'dark',
  'inverted',
  'cyber-lime',
  'odyssey',
  'bathymetric-cyan',
  'aurora-radar',
  'thermal-noir',
  'midnight-aureole',
  'golden',
  'aureole',
  'copper-oxide',
  'parchment-fade',
  'riso-orchard',
  'railway-annual',
  'primary-grid',
  'screenprint-pop',
  'soviet-cartography',
  'sandstormink',
  'sand',
  'sand-sage',
  'dusty',
  'voltage-red',
  'cyanotype-grid',
  'harbor-gold',
  'superman',
  'lavender-print',
  'icy-violet',
  'arctic',
  'polar-hud',
  'ivory',
  'mint',
  'pistachio',
  'tea-house',
  'peach-blossom',
  'coral',
  'candy',
  'bubblegum',
]

export const SHORT_MAP_STYLE_NAMES: Record<MapStyleId, string> = {
  noir: 'Noir',
  dark: 'Dark',
  inverted: 'Inverted',
  arctic: 'Arctic',
  aureole: 'Aureole',
  'aurora-radar': 'Aurora',
  'bathymetric-cyan': 'Bathymetric',
  bubblegum: 'Bubblegum',
  candy: 'Candy',
  dusty: 'Dusty',
  golden: 'Golden',
  ivory: 'Ivory',
  'lavender-print': 'Lav Print',
  lavender: 'Lavender',
  'midnight-aureole': 'Midnight',
  mint: 'Mint',
  monochrome: 'Mono',
  outdoors: 'Outdoors',
  'peach-blossom': 'Peach',
  'polar-hud': 'Polar HUD',
  'primary-grid': 'Primary Grid',
  'railway-annual': 'Railway',
  'riso-orchard': 'Riso',
  sand: 'Sand',
  'sand-sage': 'Sand Sage',
  sandstormink: 'Sandstorm',
  'screenprint-pop': 'Screenprint',
  'thermal-noir': 'Thermal',
  'soviet-cartography': 'Soviet',
  blueprint: 'Blueprint',
  whiteprint: 'Whiteprint',
  blackprint: 'Blackprint',
  'sepia-antique': 'Sepia Antique',
  'parchment-fade': 'Parchment',
  'copper-oxide': 'Copper',
  coral: 'Coral',
  'icy-violet': 'Icy Violet',
  pistachio: 'Pistachio',
  'tea-house': 'Tea House',
  neon: 'Neon',
  'cyber-lime': 'Cyber Lime',
  moonlight: 'Moonlight',
  'voltage-red': 'Voltage Red',
  'noir-signal': 'Noir Signal',
  'cyanotype-grid': 'Cyanotype',
  'harbor-gold': 'Harbor Gold',
  superman: 'Superman',
  decimal: 'Decimal',
  odyssey: 'Odyssey',
  satellite: 'Satellite',
}

const THUMBNAIL_CENTER: [number, number] = [121.4737, 31.2304]
const THUMBNAIL_ZOOM = 11.2
const THUMB_VERSION = '20260521a'
const thumb = (name: string) => `/style-thumbs/${name}.png?v=${THUMB_VERSION}`

const STYLE_THUMBNAILS: Record<MapStyleId, string> = {
  noir: thumb('noir'),
  dark: thumb('dark'),
  inverted: thumb('inverted'),
  arctic: thumb('arctic'),
  aureole: thumb('aureole'),
  'aurora-radar': thumb('aurora-radar'),
  'bathymetric-cyan': thumb('bathymetric-cyan'),
  bubblegum: thumb('bubblegum'),
  candy: thumb('candy'),
  dusty: thumb('dusty'),
  golden: thumb('golden'),
  ivory: thumb('ivory'),
  'lavender-print': thumb('lavender-print'),
  lavender: thumb('lavender'),
  'midnight-aureole': thumb('midnight-aureole'),
  mint: thumb('mint'),
  monochrome: thumb('monochrome'),
  outdoors: thumb('outdoors'),
  'peach-blossom': thumb('peach-blossom'),
  'polar-hud': thumb('polar-hud'),
  'primary-grid': thumb('primary-grid'),
  'railway-annual': thumb('railway-annual'),
  'riso-orchard': thumb('riso-orchard'),
  sand: thumb('sand'),
  'sand-sage': thumb('sand-sage'),
  sandstormink: thumb('sandstormink'),
  'screenprint-pop': thumb('screenprint-pop'),
  'thermal-noir': thumb('thermal-noir'),
  'soviet-cartography': thumb('soviet-cartography'),
  blueprint: thumb('blueprint'),
  whiteprint: thumb('whiteprint'),
  blackprint: thumb('blackprint'),
  'sepia-antique': thumb('sepia-antique'),
  'parchment-fade': thumb('parchment-fade'),
  'copper-oxide': thumb('copper-oxide'),
  coral: thumb('coral'),
  'icy-violet': thumb('icy-violet'),
  pistachio: thumb('pistachio'),
  'tea-house': thumb('tea-house'),
  neon: thumb('neon'),
  'cyber-lime': thumb('cyber-lime'),
  moonlight: thumb('moonlight'),
  'voltage-red': thumb('voltage-red'),
  'noir-signal': thumb('noir-signal'),
  'cyanotype-grid': thumb('cyanotype-grid'),
  'harbor-gold': thumb('harbor-gold'),
  superman: thumb('superman'),
  decimal: thumb('decimal'),
  odyssey: thumb('odyssey'),
  satellite: thumb('satellite'),
}

interface MapStyleSectionProps {
  inlineCount?: number
  showSeeAll?: boolean
  onSeeAll?: () => void
  onSeeAllMouseEnter?: () => void
  onSeeAllMouseLeave?: () => void
}

export function MapStyleSection({
  inlineCount,
  showSeeAll = false,
  onSeeAll,
  onSeeAllMouseEnter,
  onSeeAllMouseLeave,
}: MapStyleSectionProps = {}) {
  const mapStyle = useStore((s) => s.mapStyle)
  const mapOpacity = useStore((s) => s.mapOpacity)
  const mapLabels = useStore((s) => s.mapLabels)
  const mapInstance = useStore((s) => s.mapInstance)
  const setMapStyle = useStore((s) => s.setMapStyle)
  const setMapOpacity = useStore((s) => s.setMapOpacity)
  const setMapLabels = useStore((s) => s.setMapLabels)

  useEffect(() => {
    if (!mapInstance) return
    setMapLabelsVisible(mapInstance, mapLabels)
  }, [mapInstance, mapLabels])

  useEffect(() => {
    if (!mapInstance) return
    const applyLabels = () => setMapLabelsVisible(mapInstance, mapLabels)
    const handleStyleLoad = () => {
      snapshotPlaceLabelVisibility(mapInstance)
      applyLabels()
    }
    mapInstance.on('style.load', handleStyleLoad)
    return () => {
      mapInstance.off('style.load', handleStyleLoad)
    }
  }, [mapInstance, mapLabels])

  const stylesToShow = inlineCount ? MAP_STYLE_ORDER.slice(0, inlineCount) : MAP_STYLE_ORDER

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-primary whitespace-nowrap">
          Map Style
        </label>
        <div className="ml-auto shrink-0">
          <ProGate feature="canToggleMapLabels">
            <button
              onClick={() => setMapLabels(!mapLabels)}
              className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-headline font-bold uppercase tracking-wide transition-colors ${
                mapLabels
                  ? 'bg-primary/15 text-primary'
                  : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
              }`}
              title={mapLabels ? 'Hide labels' : 'Show labels'}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 11 }}>
                {mapLabels ? 'label' : 'label_off'}
              </span>
              Labels
            </button>
          </ProGate>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {stylesToShow.map((id) => {
          const isSelected = mapStyle === id
          const card = (
            <button
              key={id}
              onClick={() => setMapStyle(id)}
              title={MAP_STYLES[id].label}
              className={`relative w-full rounded-lg overflow-hidden transition-all flex flex-col ${
                isSelected ? 'ring-2 ring-primary' : 'ring-1 ring-white/5 hover:ring-white/20'
              }`}
            >
              <div className="aspect-[5/4] w-full bg-surface-container-high">
                <MapStyleThumb styleId={id} />
              </div>
              <div className="px-1 py-1 bg-surface-container flex items-center justify-between gap-0.5">
                <span className="text-[8px] font-headline font-bold text-on-surface uppercase tracking-wide truncate">
                  {SHORT_MAP_STYLE_NAMES[id]}
                </span>
                {isSelected && (
                  <span className="material-symbols-outlined text-primary shrink-0" style={{ fontSize: 10 }}>
                    check_circle
                  </span>
                )}
              </div>
            </button>
          )
          if (!PRO_ONLY_MAP_STYLES.includes(id)) return card
          return (
            <ProGate key={`pro-${id}`} feature="allowedMapStyles" value={id}>
              {card}
            </ProGate>
          )
        })}
      </div>

      {showSeeAll && (
        <button
          onClick={onSeeAll}
          onMouseEnter={onSeeAllMouseEnter}
          onMouseLeave={onSeeAllMouseLeave}
          className="w-full py-1.5 text-[9px] font-headline font-bold text-on-surface-variant border border-white/10 rounded-md transition-colors text-center uppercase tracking-wider hover:text-primary hover:border-primary/40"
        >
          See all styles
        </button>
      )}

      <div className="grid grid-cols-[80px_34px_minmax(0,1fr)] items-center gap-2 text-[10px] font-headline text-on-surface-variant">
        <span>Opacity</span>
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
    </section>
  )
}

export function MapStyleThumb({ styleId }: { styleId: MapStyleId }) {
  const [fallbackToLive, setFallbackToLive] = useState(false)
  if (!fallbackToLive) {
    return (
      <div className="relative w-full h-full overflow-hidden">
        <img
          src={STYLE_THUMBNAILS[styleId]}
          alt={SHORT_MAP_STYLE_NAMES[styleId]}
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1] origin-center transform-gpu"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
            setFallbackToLive(true)
          }}
        />
      </div>
    )
  }
  return <LiveMapStyleThumb styleId={styleId} />
}

function LiveMapStyleThumb({ styleId }: { styleId: MapStyleId }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const styleUrl = MAP_STYLES[styleId].url
    if (!ref.current) return
    ref.current.innerHTML = ''

    const map = new mapboxgl.Map({
      container: ref.current,
      style: styleUrl,
      center: THUMBNAIL_CENTER,
      zoom: THUMBNAIL_ZOOM,
      bearing: 0,
      pitch: 0,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
    })

    const hideLabels = () => setMapLabelsVisible(map, false)

    map.on('style.load', () => {
      snapshotPlaceLabelVisibility(map)
      hideLabels()
    })
    map.on('styledata', hideLabels)
    map.once('load', () => {
      hideLabels()
      map.resize()
    })

    return () => {
      map.remove()
    }
  }, [styleId])

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={ref} className="absolute inset-0 scale-[2] origin-center transform-gpu" />
    </div>
  )
}
