import { useMemo, useState } from 'react'
import { Rnd } from 'react-rnd'
import { useStore } from '../../../store'
import { resolveMultiLayout } from '../../../templates/applyMultiTemplate'
import { MultiSlotView } from './MultiSlotView'
import { MultiMapWidget } from './MultiMapWidget'
import { MultiTrailSvgWidget } from './MultiTrailSvgWidget'
import { STYLE_PRESETS } from '../../../templates/presets'
import { formatDistance } from '../../../lib/format'
import {
  AlignmentGuidesOverlay,
  computeAlignmentGuides,
  type GuideRect,
} from './alignmentGuides'

/**
 * Timeline Ribbon: chronological thumbnail band + cumulative-distance chart.
 * Switches from one row to two rows so it can still present 20 activities.
 */
export function TimelineRibbon() {
  const [alignmentGuides, setAlignmentGuides] = useState<ReturnType<typeof computeAlignmentGuides>>([])
  const canvasSize = useStore((s) => s.canvasSize)
  const activitySet = useStore((s) => s.activitySet)
  const assignments = useStore((s) => s.multiSlotAssignments)
  const editorMode = useStore((s) => s.editorMode)
  const presetId = useStore((s) => s.stylePresetId)
  const trailColor = useStore((s) => s.trailStyle.color)
  const fontColor = useStore((s) => s.fontColor)
  const preset = STYLE_PRESETS[presetId]
  const labelColor = fontColor ?? trailColor
  const advancedMode = useStore((s) => s.advancedMode)
  const canvasZoom = useStore((s) => s.canvasZoom)
  const slotOverrides = useStore((s) => s.slotOverrides)
  const setSlotOverride = useStore((s) => s.setSlotOverride)

  const layout = useMemo(
    () => resolveMultiLayout('timeline_ribbon', canvasSize),
    [canvasSize],
  )

  if (!activitySet) return null

  const active = activitySet.activities
    .filter((a) => activitySet.activeIds.includes(a.id) && a.data && !a.parseError)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .slice(0, 20)

  if (active.length === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center font-headline text-on-surface-variant">
        No active trails
      </div>
    )
  }

  const headerBottom = Math.max(
    ...Object.values(layout).map((r) => r.px.y + r.px.h),
  )
  // Strip occupies middle band; chart occupies bottom band.
  const stripY = headerBottom + Math.round(canvasSize.height * 0.04)
  const chartH = Math.round(canvasSize.height * 0.18)
  const bottomPad = Math.round(canvasSize.height * 0.05)
  const chartY = canvasSize.height - bottomPad - chartH
  const stripH = chartY - stripY - Math.round(canvasSize.height * 0.02)
  const stripX = Math.round(canvasSize.width * 0.04)
  const stripW = canvasSize.width - 2 * stripX

  const n = active.length
  const rows = n <= 10 ? 1 : 2
  const cols = Math.ceil(n / rows)
  const gap = 6
  const rowGap = rows === 1 ? 0 : Math.round(canvasSize.height * 0.02)
  const thumbW = Math.floor((stripW - gap * (cols - 1)) / cols)
  const thumbH = Math.floor((stripH - rowGap * Math.max(0, rows - 1)) / rows)
  // Label band must honor thumb width too, or narrow cells get giant text.
  // Cap at ~18% of thumb width; minimum 14px for legibility, max 26px overall.
  const labelBand = Math.min(
    Math.max(14, Math.round(thumbW * 0.18)),
    26,
    Math.round(thumbH * 0.18),
  )
  // Label text sits inside the label band — cap font at ~50% of band, and
  // ~14% of thumb width so two tokens ("3/21", "83.0") fit side-by-side.
  const labelFontPx = Math.min(
    Math.round(labelBand * 0.5),
    Math.round(thumbW * 0.14),
  )

  // Cumulative distance chart data
  const distancesKm = active.map((r) => (r.data?.summary.distance ?? 0) / 1000)
  const cumulative: number[] = []
  let sum = 0
  for (const d of distancesKm) {
    sum += d
    cumulative.push(sum)
  }
  const maxCum = cumulative[cumulative.length - 1] || 1
  const chartPadX = 20
  const chartPadY = 12
  const innerW = stripW - 2 * chartPadX
  const innerH = chartH - 2 * chartPadY
  const chartPoints = cumulative.map((c, i) => {
    const x = chartPadX + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW)
    const y = chartPadY + innerH - (c / maxCum) * innerH
    return { x, y }
  })
  const pathD = chartPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ')
  const areaD = `${pathD} L ${chartPadX + innerW} ${chartPadY + innerH} L ${chartPadX} ${chartPadY + innerH} Z`

  const guideRects: Record<string, GuideRect> = {}
  for (const [id, resolved] of Object.entries(layout)) {
    const ov = slotOverrides[id]
    guideRects[id] = {
      x: ov?.x ?? resolved.px.x,
      y: ov?.y ?? resolved.px.y,
      w: ov?.width ?? resolved.px.w,
      h: ov?.height ?? resolved.px.h,
    }
  }
  active.forEach((_, i) => {
    const slotId = `ribbon-${i}`
    const col = i % cols
    const row = Math.floor(i / cols)
    const ov = slotOverrides[slotId]
    guideRects[slotId] = {
      x: ov?.x ?? stripX + col * (thumbW + gap),
      y: ov?.y ?? stripY + row * (thumbH + rowGap),
      w: ov?.width ?? thumbW,
      h: ov?.height ?? thumbH,
    }
  })

  function showAlignmentGuides(id: string, rect: GuideRect) {
    setAlignmentGuides(computeAlignmentGuides(id, rect, guideRects, canvasSize))
  }

  function clearAlignmentGuides() {
    setAlignmentGuides([])
  }

  return (
    <>
      {/* Header slots */}
      {Object.entries(layout).map(([id, resolved]) => {
        const ov = slotOverrides[id]
        const effective = ov
          ? {
              ...resolved,
              px: {
                x: ov.x ?? resolved.px.x,
                y: ov.y ?? resolved.px.y,
                w: ov.width ?? resolved.px.w,
                h: ov.height ?? resolved.px.h,
              },
            }
          : resolved

        if (advancedMode) {
          return (
            <Rnd
              key={id}
              position={{ x: effective.px.x, y: effective.px.y }}
              size={{ width: effective.px.w, height: effective.px.h }}
              scale={canvasZoom}
              onDragStop={(_, d) => {
                clearAlignmentGuides()
                setSlotOverride(id, { x: d.x, y: d.y })
              }}
              onDrag={(_, d) => showAlignmentGuides(id, {
                x: d.x,
                y: d.y,
                w: effective.px.w,
                h: effective.px.h,
              })}
              onResize={(_, __, ref, ___, pos) => showAlignmentGuides(id, {
                x: pos.x,
                y: pos.y,
                w: ref.offsetWidth,
                h: ref.offsetHeight,
              })}
              onResizeStop={(_, __, ref, ___, pos) =>
                {
                clearAlignmentGuides()
                setSlotOverride(id, {
                  x: pos.x, y: pos.y,
                  width: ref.offsetWidth, height: ref.offsetHeight,
                })
                }
              }
              minWidth={60}
              minHeight={40}
              style={{ zIndex: 2 }}
            >
              <MultiSlotView
                resolved={{ ...effective, px: { x: 0, y: 0, w: effective.px.w, h: effective.px.h } }}
                assignment={assignments[id] ?? null}
                isSelected={false}
                onSelect={() => {}}
                embedded
              />
            </Rnd>
          )
        }
        return (
          <MultiSlotView
            key={id}
            resolved={effective}
            assignment={assignments[id] ?? null}
            isSelected={false}
            onSelect={() => {}}
          />
        )
      })}

      {/* Thumbnail strip */}
      {active.map((rec, i) => {
        const slotId = `ribbon-${i}`
        const col = i % cols
        const row = Math.floor(i / cols)
        const defaultX = stripX + col * (thumbW + gap)
        const defaultY = stripY + row * (thumbH + rowGap)
        const ov = slotOverrides[slotId]
        const cellX = ov?.x ?? defaultX
        const cellY = ov?.y ?? defaultY
        const cellW = ov?.width ?? thumbW
        const cellH = ov?.height ?? thumbH
        const mapH = Math.max(40, cellH - labelBand)

        const cellBody = (
          <div
            className="w-full h-full rounded-[8px] overflow-hidden relative"
            style={{ background: preset.typography.onSurfaceColor + '14' }}
          >
            {editorMode === 'map' ? (
              <MultiMapWidget
                slotId={slotId}
                px={{ x: 0, y: 0, w: cellW, h: mapH }}
                activities={[rec]}
                activeIds={[rec.id]}
              />
            ) : (
              <MultiTrailSvgWidget
                px={{ x: 0, y: 0, w: cellW, h: mapH }}
                activities={[rec]}
                activeIds={[rec.id]}
              />
            )}
            <div
              className="absolute left-0 right-0 bottom-0 flex items-center justify-between px-1 font-headline"
              style={{
                height: labelBand,
                fontSize: Math.max(8, labelFontPx),
                color: labelColor,
                background: 'rgba(0,0,0,0.35)',
                lineHeight: 1,
              }}
            >
              <span className="truncate">{formatDate(rec.startTime)}</span>
              <span style={{ fontWeight: 700 }}>
                {distancesKm[i].toFixed(1)}
              </span>
            </div>
          </div>
        )

        if (advancedMode) {
          return (
            <Rnd
              key={slotId}
              position={{ x: cellX, y: cellY }}
              size={{ width: cellW, height: cellH }}
              scale={canvasZoom}
              onDragStop={(_, d) => {
                clearAlignmentGuides()
                setSlotOverride(slotId, { x: d.x, y: d.y })
              }}
              onDrag={(_, d) => showAlignmentGuides(slotId, {
                x: d.x,
                y: d.y,
                w: cellW,
                h: cellH,
              })}
              onResize={(_, __, ref, ___, pos) => showAlignmentGuides(slotId, {
                x: pos.x,
                y: pos.y,
                w: ref.offsetWidth,
                h: ref.offsetHeight,
              })}
              onResizeStop={(_, __, ref, ___, pos) =>
                {
                clearAlignmentGuides()
                setSlotOverride(slotId, {
                  x: pos.x, y: pos.y,
                  width: ref.offsetWidth, height: ref.offsetHeight,
                })
                }
              }
              minWidth={50}
              minHeight={50}
              style={{ zIndex: 1 }}
            >
              {cellBody}
            </Rnd>
          )
        }

        return (
          <div
            key={slotId}
            className="absolute"
            style={{ left: cellX, top: cellY, width: cellW, height: cellH }}
          >
            {cellBody}
          </div>
        )
      })}

      {/* Cumulative distance chart */}
      <div
        className="absolute"
        style={{ left: stripX, top: chartY, width: stripW, height: chartH }}
      >
        <svg
          width={stripW}
          height={chartH}
          viewBox={`0 0 ${stripW} ${chartH}`}
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d={areaD} fill={labelColor} fillOpacity={0.15} />
          <path
            d={pathD}
            stroke={labelColor}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {chartPoints.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={2.5} fill={labelColor} />
          ))}
          <text
            x={chartPadX}
            y={chartPadY - 2}
            fill={preset.typography.onSurfaceColor}
            fontSize={10}
            fontFamily={preset.typography.bodyFamily}
            style={{ letterSpacing: '0.12em', textTransform: 'uppercase' }}
          >
            Cumulative Distance · {formatDistance(maxCum * 1000)} km
          </text>
        </svg>
      </div>
      {advancedMode && (
        <AlignmentGuidesOverlay guides={alignmentGuides} canvas={canvasSize} />
      )}
    </>
  )
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${d.getMonth() + 1}/${d.getDate()}`
}
