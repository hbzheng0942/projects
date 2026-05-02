import { useStore } from '../../../store'
import { computeGradientSegments } from '../../../lib/trailGradient'
import type { ActivityData } from '../../../types/activity'

interface TrailSvgWidgetProps {
  px: { x: number; y: number; w: number; h: number }
  /**
   * When true the widget fills its parent (position absolute inset-0) and
   * the SVG uses width/height="100%" with a viewBox so it scales live
   * during Rnd resize without needing explicit pixel dimensions.
   */
  embedded?: boolean
}

/**
 * Renders the activity trail as a pure SVG — no Mapbox required.
 * Used in photo mode where the background is an image/solid/gradient.
 *
 * Coordinate transform:
 *   - Compute bounding box of all [lng, lat] pairs
 *   - Scale uniformly to fill slot rect with 8% padding on each side
 *   - Center within the slot
 *   - Flip Y axis (lat increases upward, SVG Y increases downward)
 */
function projectToRect(
  coords: [number, number][],
  w: number,
  h: number,
  padFraction = 0.08,
): string {
  if (coords.length === 0) return ''
  const lngs = coords.map((c) => c[0])
  const lats = coords.map((c) => c[1])
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const padX = w * padFraction
  const padY = h * padFraction
  const usableW = w - 2 * padX
  const usableH = h - 2 * padY
  const spanLng = maxLng - minLng || 1e-9
  const spanLat = maxLat - minLat || 1e-9
  const scale = Math.min(usableW / spanLng, usableH / spanLat)
  // Center the scaled bbox within the usable area
  const offX = padX + (usableW - spanLng * scale) / 2
  const offY = padY + (usableH - spanLat * scale) / 2
  return coords
    .map(([lng, lat]) => {
      const x = offX + (lng - minLng) * scale
      const y = offY + (maxLat - lat) * scale // Y-flip
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

function createProjector(
  coords: [number, number][],
  w: number,
  h: number,
  padFraction = 0.08,
) {
  const lngs = coords.map((c) => c[0])
  const lats = coords.map((c) => c[1])
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const padX = w * padFraction
  const padY = h * padFraction
  const usableW = w - 2 * padX
  const usableH = h - 2 * padY
  const spanLng = maxLng - minLng || 1e-9
  const spanLat = maxLat - minLat || 1e-9
  const scale = Math.min(usableW / spanLng, usableH / spanLat)
  const offX = padX + (usableW - spanLng * scale) / 2
  const offY = padY + (usableH - spanLat * scale) / 2
  return ([lng, lat]: [number, number]) => ({
    x: offX + (lng - minLng) * scale,
    y: offY + (maxLat - lat) * scale,
  })
}

// Normalized viewBox size used in embedded mode — coords projected into this space
const VB = 1000

/** Project coords into a VB×VB space for the embedded viewBox mode. */
function projectToViewBox(coords: [number, number][]): {
  points: string
  start: { x: number; y: number }
  end: { x: number; y: number }
  project: (c: [number, number]) => { x: number; y: number }
  projected: { x: number; y: number }[]
} {
  const project = createProjector(coords, VB, VB)
  const projected = coords.map((c) => project(c))
  const pts = projected.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  return { points: pts, start: projected[0], end: projected[projected.length - 1], project, projected }
}

function pointAtFraction(points: { x: number; y: number }[], fraction: number) {
  if (points.length === 0) return { x: 0, y: 0 }
  const segs: number[] = []
  let total = 0
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
    segs.push(d)
    total += d
  }
  const target = total * Math.max(0, Math.min(1, fraction))
  let cum = 0
  for (let i = 0; i < segs.length; i++) {
    if (cum + segs[i] >= target) {
      const t = segs[i] === 0 ? 0 : (target - cum) / segs[i]
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * t,
        y: points[i].y + (points[i + 1].y - points[i].y) * t,
      }
    }
    cum += segs[i]
  }
  return points[points.length - 1]
}

function buildGradientSegments(
  activity: ActivityData,
  project: (c: [number, number]) => { x: number; y: number },
  encoding: 'speed' | 'elevation' | 'heartRate',
) {
  const geo = computeGradientSegments(activity.trackPoints, encoding)
  return geo.features.map((f, idx) => {
    const c0 = f.geometry.coordinates[0] as [number, number]
    const c1 = f.geometry.coordinates[1] as [number, number]
    const p0 = project(c0)
    const p1 = project(c1)
    return {
      key: `${idx}-${f.properties?.color ?? ''}`,
      x1: p0.x,
      y1: p0.y,
      x2: p1.x,
      y2: p1.y,
      color: String(f.properties?.color ?? '#00D67C'),
    }
  })
}

export function TrailSvgWidget({ px, embedded = false }: TrailSvgWidgetProps) {
  const activity = useStore((s) => s.activity)
  const trailStyle = useStore((s) => s.trailStyle)
  const kmMarkers = useStore((s) => s.kmMarkers)
  const gradientEncoding = useStore((s) => s.gradientEncoding)

  if (!activity) return null

  const coords = activity.geojson.geometry.coordinates as [number, number][]
  const glowBlur = trailStyle.thickness * Math.max(0, trailStyle.glowIntensity) * 0.8
  const hasGlow = trailStyle.glowIntensity > 0

  // ── Embedded mode: viewBox-based, fills parent, preserves aspect ratio ──
  if (embedded) {
    const { points, start, end, project, projected } = projectToViewBox(coords)
    const gradientSegs =
      gradientEncoding !== 'none'
        ? buildGradientSegments(activity, project, gradientEncoding)
        : []
    const milestonePts = kmMarkers ? [0.2, 0.4, 0.6, 0.8].map((f) => pointAtFraction(projected, f)) : []
    const totalDistKm = activity.summary.distance / 1000
    return (
      <div className="absolute inset-0 overflow-hidden rounded-[12px]" style={{ pointerEvents: 'none' }}>
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${VB} ${VB}`}
          preserveAspectRatio="xMidYMid meet"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0"
        >
          {hasGlow && (
            <defs>
              <filter id="svg-trail-glow-emb" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur in="SourceGraphic" stdDeviation={glowBlur * (VB / Math.max(px.w, px.h || 1))} result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
          )}
          {hasGlow && <polyline points={points} stroke={trailStyle.color} strokeWidth={trailStyle.thickness * 4} strokeOpacity={0.05 * trailStyle.glowIntensity} fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#svg-trail-glow-emb)" />}
          {hasGlow && <polyline points={points} stroke={trailStyle.color} strokeWidth={trailStyle.thickness * 2} strokeOpacity={0.3 * trailStyle.glowIntensity} fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#svg-trail-glow-emb)" />}
          {gradientEncoding === 'none' ? (
            <polyline points={points} stroke={trailStyle.color} strokeWidth={trailStyle.thickness} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            gradientSegs.map((seg) => (
              <line
                key={seg.key}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke={seg.color}
                strokeWidth={trailStyle.thickness}
                strokeLinecap="round"
              />
            ))
          )}
          {milestonePts.map((p, idx) => (
            <g key={`m-emb-${idx}`}>
              <rect x={p.x - 14} y={p.y - 9} width={28} height={16} rx={8} fill="rgba(91,93,94,0.75)" stroke="rgba(255,255,255,0.75)" strokeWidth={1} />
              <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={9} fill="#fff" fontFamily="Noto Sans, sans-serif">
                {Math.round(totalDistKm * (idx + 1) * 0.2)}
              </text>
            </g>
          ))}
          <circle cx={start.x} cy={start.y} r={12} fill="#00FF88" stroke="white" strokeWidth={3} />
          <defs>
            <pattern id="checker-emb" x="0" y="0" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="4" height="4" fill="#111" /><rect x="4" y="4" width="4" height="4" fill="#111" />
              <rect x="4" y="0" width="4" height="4" fill="#fff" /><rect x="0" y="4" width="4" height="4" fill="#fff" />
            </pattern>
          </defs>
          <circle cx={end.x} cy={end.y} r={12} fill="url(#checker-emb)" />
          <circle cx={end.x} cy={end.y} r={12} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={3} />
        </svg>
      </div>
    )
  }

  // ── Normal mode: explicit pixel dimensions ──
  const points = projectToRect(coords, px.w, px.h)
  const firstCoord = coords[0]
  const lastCoord = coords[coords.length - 1]

  const project = createProjector(coords, px.w, px.h)
  const projected = coords.map((c) => project(c))
  const gradientSegs =
    gradientEncoding !== 'none'
      ? buildGradientSegments(activity, project, gradientEncoding)
      : []
  const milestonePts = kmMarkers ? [0.2, 0.4, 0.6, 0.8].map((f) => pointAtFraction(projected, f)) : []
  const totalDistKm = activity.summary.distance / 1000

  const startPt = project(firstCoord)
  const endPt = project(lastCoord)

  return (
    <div
      className="absolute overflow-hidden rounded-[12px]"
      style={{ left: px.x, top: px.y, width: px.w, height: px.h }}
    >
      <svg
        width={px.w}
        height={px.h}
        viewBox={`0 0 ${px.w} ${px.h}`}
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0"
      >
        {hasGlow && (
          <defs>
            <filter id="svg-trail-glow-photo" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur in="SourceGraphic" stdDeviation={glowBlur} result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
        )}

        {/* Bloom layer */}
        {hasGlow && (
          <polyline
            points={points}
            stroke={trailStyle.color}
            strokeWidth={trailStyle.thickness * 4}
            strokeOpacity={0.05 * trailStyle.glowIntensity}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#svg-trail-glow-photo)"
          />
        )}

        {/* Glow layer */}
        {hasGlow && (
          <polyline
            points={points}
            stroke={trailStyle.color}
            strokeWidth={trailStyle.thickness * 2}
            strokeOpacity={0.3 * trailStyle.glowIntensity}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#svg-trail-glow-photo)"
          />
        )}

        {/* Core trail */}
        {gradientEncoding === 'none' ? (
          <polyline
            points={points}
            stroke={trailStyle.color}
            strokeWidth={trailStyle.thickness}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          gradientSegs.map((seg) => (
            <line
              key={seg.key}
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke={seg.color}
              strokeWidth={trailStyle.thickness}
              strokeLinecap="round"
            />
          ))
        )}

        {milestonePts.map((p, idx) => (
          <g key={`m-${idx}`}>
            <rect x={p.x - 14} y={p.y - 9} width={28} height={16} rx={8} fill="rgba(91,93,94,0.75)" stroke="rgba(255,255,255,0.75)" strokeWidth={1} />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={9} fill="#fff" fontFamily="Noto Sans, sans-serif">
              {Math.round(totalDistKm * (idx + 1) * 0.2)}
            </text>
          </g>
        ))}

        {/* Start marker — green circle */}
        <circle cx={startPt.x} cy={startPt.y} r={6} fill="#00FF88" stroke="white" strokeWidth={1.5} />

        {/* End marker — checkered circle */}
        <defs>
          <pattern id="checker" x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="2" height="2" fill="#111" />
            <rect x="2" y="2" width="2" height="2" fill="#111" />
            <rect x="2" y="0" width="2" height="2" fill="#fff" />
            <rect x="0" y="2" width="2" height="2" fill="#fff" />
          </pattern>
        </defs>
        <circle cx={endPt.x} cy={endPt.y} r={6} fill="url(#checker)" />
        <circle cx={endPt.x} cy={endPt.y} r={6} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.5} />
      </svg>
    </div>
  )
}
