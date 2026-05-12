import { useStore } from '../../../store'
import type { ActivityRecord } from '../../../types/activitySet'
import { CHRONOLOGICAL_COLOR_STOPS } from '../../../lib/constants'

// Neon / aurora / sunset palettes (mirrors multiTrailLayers.ts)
const NEON_PALETTE = ['#00FFFF', '#FF00FF', '#00FF88', '#FF6600', '#FF00AA', '#FFFF00', '#00AAFF']
const AURORA_STOPS: [number, string][] = [[0, '#0044FF'], [0.33, '#00CCFF'], [0.66, '#00FF88'], [1, '#9900FF']]
const SUNSET_STOPS: [number, string][] = [[0, '#CC0022'], [0.4, '#FF6600'], [0.75, '#FFAA00'], [1, '#FFE000']]

interface MultiTrailSvgWidgetProps {
  px: { x: number; y: number; w: number; h: number }
  /** Override activity list (e.g. grid-atlas per-card); defaults to active set. */
  activities?: ActivityRecord[]
  activeIds?: string[]
  /** Fill parent container (position inset-0) and use viewBox sizing for live resize. */
  embedded?: boolean
  composition?: 'grid' | 'unified'
}

/**
 * `composition="grid"`: each trail is normalized into its own cell and
 * arranged editorially.
 * `composition="unified"`: all trails share one projected coordinate space,
 * matching the unified multi-map semantics without map tiles.
 */
export function MultiTrailSvgWidget({
  px,
  activities,
  activeIds,
  embedded = false,
  composition = 'grid',
}: MultiTrailSvgWidgetProps) {
  const activitySet = useStore((s) => s.activitySet)
  const trailStyle = useStore((s) => s.trailStyle)
  const colorMode = useStore((s) => s.trailColorMode)
  const setSelectedActivityId = useStore((s) => s.setSelectedActivityId)

  const effectiveActivities = activities ?? activitySet?.activities ?? []
  const effectiveActiveIds = activeIds ?? activitySet?.activeIds ?? []
  const activeSet = new Set(effectiveActiveIds)
  const active = effectiveActivities
    .filter((a) => activeSet.has(a.id) && a.data && !a.parseError)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  if (active.length === 0) {
    return (
      <div
        className="absolute flex items-center justify-center"
        style={{ left: px.x, top: px.y, width: px.w, height: px.h }}
      >
        <p className="font-headline text-sm text-on-surface-variant/70">No active trails</p>
      </div>
    )
  }

  // In embedded mode use a fixed virtual canvas so the SVG scales with its container
  const VB = 1000
  const svgW = embedded ? VB : px.w
  const svgH = embedded ? VB : px.h

  const n = active.length
  const aspect = svgW / svgH
  const cols = n === 1 ? 1 : Math.min(n, Math.max(1, Math.round(Math.sqrt(n * aspect))))
  const rows = Math.ceil(n / cols)
  const gap = n === 1 ? 0 : Math.max(embedded ? 10 : 4, Math.min(svgW, svgH) * 0.02)
  const cellW = (svgW - gap * (cols - 1)) / cols
  const cellH = (svgH - gap * (rows - 1)) / rows

  const glowBlur = trailStyle.thickness * Math.max(0, trailStyle.glowIntensity) * 0.8
  const hasGlow = trailStyle.glowIntensity > 0 && colorMode !== 'heatmap'

  // Heatmap: very low per-trail core opacity so overlaps accumulate visually
  // (single trail ≈18%, five ≈65%, nine ≈82%). Boost bloom for dense areas.
  const bloomOpacity = colorMode === 'heatmap' ? 0.18 : clampOpacity(0.05 * trailStyle.glowIntensity)
  const glowOpacity = colorMode === 'heatmap' ? 0.35 : clampOpacity(0.3 * trailStyle.glowIntensity)
  const coreOpacity = colorMode === 'heatmap' ? 0.18 : 1

  const containerStyle: React.CSSProperties = embedded
    ? {
        position: 'absolute',
        left: px.x,
        top: px.y,
        width: px.w,
        height: px.h,
        overflow: 'hidden',
        borderRadius: 12,
      }
    : { position: 'absolute', left: px.x, top: px.y, width: px.w, height: px.h, overflow: 'hidden', borderRadius: 12 }

  return (
    <div style={containerStyle}>
      <svg
        width={embedded ? '100%' : svgW}
        height={embedded ? '100%' : svgH}
        viewBox={`0 0 ${svgW} ${svgH}`}
        preserveAspectRatio={embedded ? 'xMidYMid meet' : undefined}
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0"
      >
        {hasGlow && (
          <defs>
            <filter id="svg-multi-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur in="SourceGraphic" stdDeviation={glowBlur} result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
        )}

        {active.map((rec, idx) => {
          const col = idx % cols
          const row = Math.floor(idx / cols)
          const cellX = col * (cellW + gap)
          const cellY = row * (cellH + gap)
          const points = composition === 'unified'
            ? projectTrailToUnifiedBounds(rec, active, svgW, svgH)
            : projectTrailToCell(rec, cellX, cellY, cellW, cellH)
          const color = colorForTrail(rec, idx, active.length, colorMode, trailStyle.color)

          return (
            <g key={rec.id}>
              {hasGlow && (
                <polyline
                  points={points}
                  stroke={color}
                  strokeWidth={trailStyle.thickness * 4}
                  strokeOpacity={bloomOpacity}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#svg-multi-glow)"
                  style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedActivityId(rec.id)
                  }}
                />
              )}
              {hasGlow && (
                <polyline
                  points={points}
                  stroke={color}
                  strokeWidth={trailStyle.thickness * 2}
                  strokeOpacity={glowOpacity}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#svg-multi-glow)"
                  style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedActivityId(rec.id)
                  }}
                />
              )}
              <polyline
                points={points}
                stroke={color}
                strokeWidth={trailStyle.thickness}
                strokeOpacity={coreOpacity}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedActivityId(rec.id)
                }}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function projectTrailToUnifiedBounds(
  rec: ActivityRecord,
  activities: ActivityRecord[],
  width: number,
  height: number,
): string {
  const coords = rec.data!.geojson.geometry.coordinates as [number, number][]
  const bounds = activities.reduce(
    (acc, activity) => {
      const b = activity.data!.bounds
      return {
        west: Math.min(acc.west, b.west),
        east: Math.max(acc.east, b.east),
        south: Math.min(acc.south, b.south),
        north: Math.max(acc.north, b.north),
      }
    },
    {
      west: Number.POSITIVE_INFINITY,
      east: Number.NEGATIVE_INFINITY,
      south: Number.POSITIVE_INFINITY,
      north: Number.NEGATIVE_INFINITY,
    },
  )
  const spanLng = bounds.east - bounds.west || 1e-9
  const spanLat = bounds.north - bounds.south || 1e-9
  const padFraction = 0.08
  const padX = width * padFraction
  const padY = height * padFraction
  const usableW = width - 2 * padX
  const usableH = height - 2 * padY
  const scale = Math.min(usableW / spanLng, usableH / spanLat)
  const offX = padX + (usableW - spanLng * scale) / 2
  const offY = padY + (usableH - spanLat * scale) / 2

  return coords
    .map(([lng, lat]) => {
      const x = offX + (lng - bounds.west) * scale
      const y = offY + (bounds.north - lat) * scale
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

/** Project a single trail into an individual cell rect (8% inner padding). */
function projectTrailToCell(
  rec: ActivityRecord,
  cellX: number,
  cellY: number,
  cellW: number,
  cellH: number,
): string {
  const coords = rec.data!.geojson.geometry.coordinates as [number, number][]
  const b = rec.data!.bounds
  const spanLng = b.east - b.west || 1e-9
  const spanLat = b.north - b.south || 1e-9
  const padFraction = 0.08
  const padX = cellW * padFraction
  const padY = cellH * padFraction
  const usableW = cellW - 2 * padX
  const usableH = cellH - 2 * padY
  const scale = Math.min(usableW / spanLng, usableH / spanLat)
  const offX = cellX + padX + (usableW - spanLng * scale) / 2
  const offY = cellY + padY + (usableH - spanLat * scale) / 2

  return coords
    .map(([lng, lat]) => {
      const x = offX + (lng - b.west) * scale
      const y = offY + (b.north - lat) * scale
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

function colorForTrail(
  _rec: ActivityRecord,
  idx: number,
  total: number,
  mode: string,
  fallback: string,
): string {
  const t = total <= 1 ? 0 : idx / (total - 1)
  switch (mode) {
    case 'chronological': return interpolateStops(t, CHRONOLOGICAL_COLOR_STOPS)
    case 'neon': return NEON_PALETTE[idx % NEON_PALETTE.length]
    case 'aurora': return interpolateStops(t, AURORA_STOPS)
    case 'sunset': return interpolateStops(t, SUNSET_STOPS)
    default: return fallback // uniform, heatmap
  }
}

function interpolateStops(t: number, stops: readonly [number, string][]): string {
  const c = Math.max(0, Math.min(1, t))
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i]
    const [b, cb] = stops[i + 1]
    if (c >= a && c <= b) {
      const local = b === a ? 0 : (c - a) / (b - a)
      return mixHex(ca, cb, local)
    }
  }
  return stops[stops.length - 1][1]
}

function mixHex(a: string, b: string, t: number): string {
  const pa = parseHex(a)
  const pb = parseHex(b)
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t)
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t)
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t)
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

function parseHex(h: string): [number, number, number] {
  const s = h.replace('#', '')
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]
}

function clampOpacity(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.max(0, Math.min(1, value))
}
