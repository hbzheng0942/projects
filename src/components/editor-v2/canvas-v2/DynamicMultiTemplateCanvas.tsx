import { useMemo } from 'react'
import { Rnd } from 'react-rnd'
import { useStore } from '../../../store'
import { resolveMultiLayout } from '../../../templates/applyMultiTemplate'
import { MultiSlotView } from './MultiSlotView'
import { MultiMapWidget } from './MultiMapWidget'
import { MultiTrailSvgWidget } from './MultiTrailSvgWidget'
import { STYLE_PRESETS } from '../../../templates/presets'
import { formatDistance } from '../../../lib/format'
import type { ActivityRecord } from '../../../types/activitySet'
import type { ResolvedLayout } from '../../../templates/types'

type DynamicTemplateId =
  | 'cinematic_band'
  | 'atlas_wall'
  | 'contour_columns'
  | 'signal_cards'
  | 'elevation_story'
  | 'route_radar'
  | 'twin_panorama'
  | 'chrono_columns'
  | 'summit_board'
  | 'ledger_focus'

interface CellRect {
  id: string
  x: number
  y: number
  w: number
  h: number
  rec: ActivityRecord
}

interface DynamicBlueprint {
  bodyTop: number
  chart?: { x: number; y: number; w: number; h: number }
  cells: CellRect[]
  mode: 'map-cards' | 'trail-silhouettes' | 'ledger' | 'panorama'
}

const PAGE_SIZE: Record<DynamicTemplateId, number> = {
  cinematic_band: 10,
  atlas_wall: 9,
  contour_columns: 6,
  signal_cards: 7,
  elevation_story: 6,
  route_radar: 8,
  twin_panorama: 8,
  chrono_columns: 8,
  summit_board: 8,
  ledger_focus: 6,
}

export function DynamicMultiTemplateCanvas({
  page,
}: {
  page: number
}) {
  const canvasSize = useStore((s) => s.canvasSize)
  const activitySet = useStore((s) => s.activitySet)
  const layoutTemplate = useStore((s) => s.layoutTemplate as DynamicTemplateId)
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

  const baseLayout = useMemo(() => resolveMultiLayout(layoutTemplate, canvasSize), [layoutTemplate, canvasSize])

  if (!activitySet) return null

  const active = activitySet.activities
    .filter((a) => activitySet.activeIds.includes(a.id) && a.data && !a.parseError)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  if (active.length === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center font-headline text-on-surface-variant">
        No active trails
      </div>
    )
  }

  const pageSize = PAGE_SIZE[layoutTemplate]
  const totalPages = Math.max(1, Math.ceil(active.length / pageSize))
  const safePage = Math.min(page, totalPages - 1)
  const pageItems = active.slice(safePage * pageSize, (safePage + 1) * pageSize)

  const headerLayout = remapDynamicHeaders(layoutTemplate, baseLayout, canvasSize)
  const blueprint = buildBlueprint(layoutTemplate, canvasSize, pageItems)

  const cumulative = pageItems.reduce<number[]>((acc, rec) => {
    const prev = acc[acc.length - 1] ?? 0
    acc.push(prev + ((rec.data?.summary.distance ?? 0) / 1000))
    return acc
  }, [])

  return (
    <>
      {Object.entries(headerLayout).map(([id, resolved]) => {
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
              onDragStop={(_, d) => setSlotOverride(id, { x: d.x, y: d.y })}
              onResizeStop={(_, __, ref, ___, pos) =>
                setSlotOverride(id, {
                  x: pos.x,
                  y: pos.y,
                  width: ref.offsetWidth,
                  height: ref.offsetHeight,
                })
              }
              minWidth={60}
              minHeight={40}
              style={{ zIndex: 3 }}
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

      {blueprint.cells.map((cell) => {
        const slotId = `${layoutTemplate}-${safePage}-${cell.id}`
        const ov = slotOverrides[slotId]
        const finalX = ov?.x ?? cell.x
        const finalY = ov?.y ?? cell.y
        const finalW = ov?.width ?? cell.w
        const finalH = ov?.height ?? cell.h
        const body = renderCellBody({
          mode: blueprint.mode,
          editorMode,
          cell,
          labelColor,
          preset,
          finalW,
          finalH,
          slotId,
        })

        if (advancedMode) {
          return (
            <Rnd
              key={slotId}
              position={{ x: finalX, y: finalY }}
              size={{ width: finalW, height: finalH }}
              scale={canvasZoom}
              onDragStop={(_, d) => setSlotOverride(slotId, { x: d.x, y: d.y })}
              onResizeStop={(_, __, ref, ___, pos) =>
                setSlotOverride(slotId, {
                  x: pos.x,
                  y: pos.y,
                  width: ref.offsetWidth,
                  height: ref.offsetHeight,
                })
              }
              minWidth={60}
              minHeight={50}
              style={{ zIndex: 1 }}
            >
              {body}
            </Rnd>
          )
        }

        return (
          <div
            key={slotId}
            className="absolute"
            style={{ left: finalX, top: finalY, width: finalW, height: finalH }}
          >
            {body}
          </div>
        )
      })}

      {blueprint.chart && (
        <CumulativeChart
          rect={blueprint.chart}
          cumulative={cumulative}
          labelColor={labelColor}
          bodyColor={preset.typography.onSurfaceColor}
          bodyFamily={preset.typography.bodyFamily}
        />
      )}

    </>
  )
}

function remapDynamicHeaders(
  templateId: DynamicTemplateId,
  layout: ResolvedLayout,
  canvasSize: { width: number; height: number },
): ResolvedLayout {
  const patterns = headerPatterns(templateId)
  const next: ResolvedLayout = {}
  for (const [slotId, rect] of Object.entries(patterns)) {
    const base = layout[slotId]
    if (!base) continue
    next[slotId] = {
      ...base,
      px: {
        x: Math.round(rect.x * canvasSize.width),
        y: Math.round(rect.y * canvasSize.height),
        w: Math.round(rect.w * canvasSize.width),
        h: Math.round(rect.h * canvasSize.height),
      },
    }
  }
  return next
}

function headerPatterns(templateId: DynamicTemplateId) {
  switch (templateId) {
    case 'atlas_wall':
      return { hero: rect(0.33, 0.05, 0.34, 0.10), 'sec-1': rect(0.33, 0.15, 0.16, 0.05), 'sec-2': rect(0.51, 0.15, 0.16, 0.05) }
    case 'cinematic_band':
      return { hero: rect(0.06, 0.05, 0.36, 0.08), 'sec-1': rect(0.76, 0.05, 0.18, 0.05), 'sec-2': rect(0.76, 0.11, 0.18, 0.05), 'tert-1': rect(0.06, 0.86, 0.24, 0.05), 'tert-2': rect(0.38, 0.86, 0.24, 0.05), 'tert-3': rect(0.70, 0.86, 0.24, 0.05) }
    case 'contour_columns':
      return { hero: rect(0.26, 0.06, 0.48, 0.08), 'sec-1': rect(0.08, 0.10, 0.16, 0.06), 'sec-2': rect(0.76, 0.10, 0.16, 0.06), 'tert-1': rect(0.76, 0.24, 0.16, 0.06), 'tert-2': rect(0.08, 0.24, 0.16, 0.06), 'tert-3': rect(0.40, 0.82, 0.20, 0.05) }
    case 'signal_cards':
      return { hero: rect(0.08, 0.06, 0.34, 0.10), 'sec-1': rect(0.08, 0.18, 0.18, 0.06), 'sec-2': rect(0.30, 0.18, 0.18, 0.06), 'sec-3': rect(0.74, 0.18, 0.18, 0.06) }
    case 'elevation_story':
      return { hero: rect(0.08, 0.06, 0.28, 0.10), 'sec-1': rect(0.08, 0.18, 0.20, 0.06), 'sec-2': rect(0.08, 0.28, 0.20, 0.06) }
    case 'route_radar':
      return { hero: rect(0.28, 0.76, 0.44, 0.08), 'sec-1': rect(0.10, 0.12, 0.18, 0.06), 'sec-2': rect(0.72, 0.12, 0.18, 0.06), 'sec-3': rect(0.10, 0.58, 0.18, 0.06), 'tert-1': rect(0.72, 0.58, 0.18, 0.06) }
    case 'twin_panorama':
      return { hero: rect(0.10, 0.05, 0.80, 0.08), 'sec-1': rect(0.10, 0.14, 0.26, 0.05), 'sec-2': rect(0.64, 0.14, 0.26, 0.05) }
    case 'chrono_columns':
      return { hero: rect(0.14, 0.05, 0.72, 0.08), 'sec-1': rect(0.12, 0.15, 0.18, 0.05), 'sec-2': rect(0.70, 0.15, 0.18, 0.05) }
    case 'summit_board':
      return { hero: rect(0.18, 0.08, 0.46, 0.12), 'sec-1': rect(0.18, 0.22, 0.18, 0.06), 'sec-2': rect(0.64, 0.22, 0.18, 0.06) }
    case 'ledger_focus':
      return { hero: rect(0.08, 0.06, 0.84, 0.08), 'sec-1': rect(0.08, 0.16, 0.84, 0.05), 'sec-2': rect(0.08, 0.23, 0.84, 0.05), 'sec-3': rect(0.08, 0.30, 0.84, 0.05) }
  }
}

function buildBlueprint(
  templateId: DynamicTemplateId,
  canvas: { width: number; height: number },
  records: ActivityRecord[],
): DynamicBlueprint {
  switch (templateId) {
    case 'atlas_wall':
      return buildGridBlueprint(canvas, records, 3, 3, 0.08, 0.26, 0.08, 'map-cards')
    case 'signal_cards':
      return buildSignalCards(canvas, records)
    case 'summit_board':
      return buildSummitBoard(canvas, records)
    case 'chrono_columns':
      return buildChronoColumns(canvas, records)
    case 'contour_columns':
      return buildContourColumns(canvas, records)
    case 'route_radar':
      return buildRouteRadar(canvas, records)
    case 'twin_panorama':
      return buildTwinPanorama(canvas, records)
    case 'elevation_story':
      return buildElevationStory(canvas, records)
    case 'cinematic_band':
      return buildCinematicBand(canvas, records)
    case 'ledger_focus':
      return buildLedgerFocus(canvas, records)
  }
}

function buildGridBlueprint(
  canvas: { width: number; height: number },
  records: ActivityRecord[],
  cols: number,
  rows: number,
  mx: number,
  top: number,
  bottom: number,
  mode: DynamicBlueprint['mode'],
): DynamicBlueprint {
  const gap = Math.round(canvas.width * 0.014)
  const x = Math.round(canvas.width * mx)
  const y = Math.round(canvas.height * top)
  const w = canvas.width - x * 2
  const h = canvas.height - y - Math.round(canvas.height * bottom)
  const cellW = Math.floor((w - gap * (cols - 1)) / cols)
  const cellH = Math.floor((h - gap * (rows - 1)) / rows)
  return {
    bodyTop: y,
    mode,
    cells: records.map((rec, i) => ({
      id: rec.id,
      x: x + (i % cols) * (cellW + gap),
      y: y + Math.floor(i / cols) * (cellH + gap),
      w: cellW,
      h: cellH,
      rec,
    })),
  }
}

function buildSignalCards(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.28)
  const w = canvas.width - x * 2
  const gap = Math.round(canvas.width * 0.018)
  const featureW = Math.round(w * 0.40)
  const smallW = Math.round((w - featureW - gap * 2) / 2)
  const featureH = Math.round(canvas.height * 0.26)
  const smallH = Math.round(canvas.height * 0.16)
  const cells: CellRect[] = []
  const first = records[0]
  if (first) cells.push({ id: first.id, x, y, w: featureW, h: featureH, rec: first })
  records.slice(1).forEach((rec, idx) => {
    const rightCol = idx % 2
    const row = Math.floor(idx / 2)
    const cx = x + featureW + gap + rightCol * (smallW + gap)
    const cy = y + row * (smallH + gap)
    cells.push({ id: rec.id, x: cx, y: cy, w: smallW, h: smallH, rec })
  })
  return { bodyTop: y, mode: 'map-cards', cells }
}

function buildContourColumns(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const top = Math.round(canvas.height * 0.30)
  const leftX = Math.round(canvas.width * 0.08)
  const rightX = Math.round(canvas.width * 0.72)
  const cellW = Math.round(canvas.width * 0.18)
  const cellH = Math.round(canvas.height * 0.10)
  const gap = Math.round(canvas.height * 0.03)
  const cells = records.map((rec, i) => ({
    id: rec.id,
    x: i % 2 === 0 ? leftX : rightX,
    y: top + Math.floor(i / 2) * (cellH + gap),
    w: cellW,
    h: cellH,
    rec,
  }))
  return { bodyTop: top, mode: 'trail-silhouettes', cells }
}

function buildRouteRadar(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const cx = canvas.width / 2
  const cy = canvas.height * 0.45
  const radius = Math.min(canvas.width, canvas.height) * 0.26
  const cellW = Math.round(canvas.width * 0.18)
  const cellH = Math.round(canvas.height * 0.10)
  const cells = records.map((rec, i) => {
    const angle = (-90 + (360 / Math.max(records.length, 1)) * i) * (Math.PI / 180)
    const x = Math.round(cx + Math.cos(angle) * radius - cellW / 2)
    const y = Math.round(cy + Math.sin(angle) * radius - cellH / 2)
    return { id: rec.id, x, y, w: cellW, h: cellH, rec }
  })
  return { bodyTop: Math.round(canvas.height * 0.20), mode: 'trail-silhouettes', cells }
}

function buildTwinPanorama(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const gap = Math.round(canvas.width * 0.014)
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.28)
  const w = canvas.width - x * 2
  const topCount = Math.max(1, Math.ceil(records.length * 0.6))
  const bottomCount = Math.max(1, records.length - topCount)
  const topH = Math.round(canvas.height * 0.14)
  const bottomH = Math.round(canvas.height * 0.21)
  const row2Y = y + topH + Math.round(canvas.height * 0.04)
  return {
    bodyTop: y,
    mode: 'panorama',
    cells: records.map((rec, i) => {
      const inTop = i < topCount
      const rowCount = inTop ? topCount : bottomCount
      const rowIndex = inTop ? i : i - topCount
      const cellW = Math.floor((w - gap * Math.max(0, rowCount - 1)) / rowCount)
      return {
        id: rec.id,
        x: x + rowIndex * (cellW + gap),
        y: inTop ? y : row2Y,
        w: cellW,
        h: inTop ? topH : bottomH,
        rec,
      }
    }),
  }
}

function buildChronoColumns(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.28)
  const w = canvas.width - x * 2
  const cols = 4
  const gap = Math.round(canvas.width * 0.018)
  const colW = Math.floor((w - gap * (cols - 1)) / cols)
  const cellH = Math.round(canvas.height * 0.18)
  const stagger = Math.round(canvas.height * 0.03)
  const secondRowY = y + cellH + Math.round(canvas.height * 0.07)
  return {
    bodyTop: y,
    mode: 'map-cards',
    cells: records.map((rec, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const oddShift = col % 2 === 1 ? stagger : 0
      return {
        id: rec.id,
        x: x + col * (colW + gap),
        y: (row === 0 ? y : secondRowY) + (row === 0 ? oddShift : -oddShift),
        w: colW,
        h: cellH,
        rec,
      }
    }),
  }
}

function buildSummitBoard(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.30)
  const w = canvas.width - x * 2
  const gap = Math.round(canvas.width * 0.014)
  const featureW = Math.round(w * 0.64)
  const featureH = Math.round(canvas.height * 0.18)
  const featureX = x + Math.round((w - featureW) / 2)
  const midY = y + featureH + Math.round(canvas.height * 0.04)
  const midW = Math.floor((w - gap * 2) / 3)
  const midH = Math.round(canvas.height * 0.14)
  const baseY = midY + midH + Math.round(canvas.height * 0.03)
  const baseW = Math.floor((w - gap * 3) / 4)
  const baseH = Math.round(canvas.height * 0.11)
  return {
    bodyTop: y,
    mode: 'map-cards',
    cells: records.map((rec, i) => {
      if (i === 0) {
        return { id: rec.id, x: featureX, y, w: featureW, h: featureH, rec }
      }
      if (i <= 3) {
        const idx = i - 1
        return {
          id: rec.id,
          x: x + idx * (midW + gap),
          y: midY,
          w: midW,
          h: midH,
          rec,
        }
      }
      const idx = i - 4
      return {
        id: rec.id,
        x: x + idx * (baseW + gap),
        y: baseY,
        w: baseW,
        h: baseH,
        rec,
      }
    }),
  }
}

function buildElevationStory(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const gap = Math.round(canvas.width * 0.014)
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.40)
  const w = canvas.width - x * 2
  const topCount = Math.min(records.length, 3)
  const bottomCount = Math.max(0, records.length - topCount)
  const topW = Math.floor((w - gap * Math.max(0, topCount - 1)) / Math.max(topCount, 1))
  const topH = Math.round(canvas.height * 0.15)
  const chartY = y + topH + Math.round(canvas.height * 0.035)
  const chartH = Math.round(canvas.height * 0.13)
  const bottomY = chartY + chartH + Math.round(canvas.height * 0.03)
  const bottomW = bottomCount > 0 ? Math.floor((w - gap * Math.max(0, bottomCount - 1)) / bottomCount) : 0
  const bottomH = Math.round(canvas.height * 0.10)
  return {
    bodyTop: y,
    mode: 'map-cards',
    chart: {
      x,
      y: chartY,
      w,
      h: chartH,
    },
    cells: records.map((rec, i) => {
      if (i < topCount) {
        return {
          id: rec.id,
          x: x + i * (topW + gap),
          y,
          w: topW,
          h: topH,
          rec,
        }
      }
      const idx = i - topCount
      return {
        id: rec.id,
        x: x + idx * (bottomW + gap),
        y: bottomY,
        w: bottomW,
        h: bottomH,
        rec,
      }
    }),
  }
}

function buildCinematicBand(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const gap = Math.round(canvas.width * 0.014)
  const x = Math.round(canvas.width * 0.06)
  const y = Math.round(canvas.height * 0.28)
  const w = canvas.width - x * 2
  const cols = records.length
  const cellW = Math.floor((w - gap * Math.max(0, cols - 1)) / Math.max(cols, 1))
  const cellH = Math.round(canvas.height * 0.18)
  return {
    bodyTop: y,
    mode: 'trail-silhouettes',
    chart: {
      x,
      y: y + cellH + Math.round(canvas.height * 0.08),
      w,
      h: Math.round(canvas.height * 0.16),
    },
    cells: records.map((rec, i) => ({
      id: rec.id,
      x: x + i * (cellW + gap),
      y,
      w: cellW,
      h: cellH,
      rec,
    })),
  }
}

function buildLedgerFocus(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.40)
  const w = canvas.width - x * 2
  const gap = Math.round(canvas.height * 0.015)
  const rowH = Math.round(canvas.height * 0.072)
  return {
    bodyTop: y,
    mode: 'ledger',
    cells: records.map((rec, i) => ({
      id: rec.id,
      x,
      y: y + i * (rowH + gap),
      w,
      h: rowH,
      rec,
    })),
  }
}

function renderCellBody({
  mode,
  editorMode,
  cell,
  labelColor,
  preset,
  finalW,
  finalH,
  slotId,
}: {
  mode: DynamicBlueprint['mode']
  editorMode: 'map' | 'photo'
  cell: CellRect
  labelColor: string
  preset: typeof STYLE_PRESETS[keyof typeof STYLE_PRESETS]
  finalW: number
  finalH: number
  slotId: string
}) {
  const mapBodyH = Math.max(40, finalH - Math.max(18, Math.round(finalH * 0.18)))
  const labelBand = finalH - mapBodyH
  const isSilhouette = mode === 'trail-silhouettes'
  const isLedger = mode === 'ledger'
  const isPanorama = mode === 'panorama'
  const cardBg = isSilhouette ? 'transparent' : preset.typography.onSurfaceColor + '12'
  const labelBg = isSilhouette ? 'transparent' : 'rgba(0,0,0,0.36)'
  const radius = isSilhouette ? 0 : isPanorama ? 16 : 12

  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{ borderRadius: radius, background: cardBg }}
    >
      {isLedger ? (
        <>
          <div
            className="absolute top-0 left-0 bottom-0"
            style={{ width: Math.round(finalW * 0.36) }}
          >
            {editorMode === 'map' ? (
              <MultiMapWidget
                slotId={slotId}
                px={{ x: 0, y: 0, w: Math.round(finalW * 0.36), h: finalH }}
                activities={[cell.rec]}
                activeIds={[cell.rec.id]}
              />
            ) : (
              <MultiTrailSvgWidget
                px={{ x: 0, y: 0, w: Math.round(finalW * 0.36), h: finalH }}
                activities={[cell.rec]}
                activeIds={[cell.rec.id]}
              />
            )}
          </div>
          <div
            className="absolute top-0 right-0 bottom-0 flex flex-col justify-center font-headline"
            style={{
              left: Math.round(finalW * 0.42),
              color: labelColor,
              fontSize: Math.max(9, Math.round(finalH * 0.22)),
              letterSpacing: '0.04em',
            }}
          >
            <div className="opacity-80">{formatDate(cell.rec.startTime)}</div>
            <div className="font-bold">{formatDistance(cell.rec.data?.summary.distance ?? 0)} km</div>
          </div>
        </>
      ) : (
        <>
          <div className="absolute inset-0">
            {isSilhouette || editorMode === 'photo' ? (
              <MultiTrailSvgWidget
                px={{ x: 0, y: 0, w: finalW, h: mapBodyH }}
                activities={[cell.rec]}
                activeIds={[cell.rec.id]}
                embedded
              />
            ) : (
              <MultiMapWidget
                slotId={slotId}
                px={{ x: 0, y: 0, w: finalW, h: mapBodyH }}
                activities={[cell.rec]}
                activeIds={[cell.rec.id]}
              />
            )}
          </div>
          <div
            className="absolute left-0 right-0 bottom-0 flex items-center justify-between px-2 font-headline"
            style={{
              height: labelBand,
              fontSize: Math.max(8, Math.round(labelBand * 0.45)),
              color: labelColor,
              background: labelBg,
              lineHeight: 1,
            }}
          >
            <span className="truncate">{formatDate(cell.rec.startTime)}</span>
            <span style={{ fontWeight: 700 }}>
              {((cell.rec.data?.summary.distance ?? 0) / 1000).toFixed(1)}
            </span>
          </div>
        </>
      )}
    </div>
  )
}

function CumulativeChart({
  rect,
  cumulative,
  labelColor,
  bodyColor,
  bodyFamily,
}: {
  rect: { x: number; y: number; w: number; h: number }
  cumulative: number[]
  labelColor: string
  bodyColor: string
  bodyFamily: string
}) {
  if (cumulative.length === 0) return null
  const maxCum = cumulative[cumulative.length - 1] || 1
  const chartPadX = 20
  const chartPadY = 12
  const innerW = rect.w - 2 * chartPadX
  const innerH = rect.h - 2 * chartPadY
  const points = cumulative.map((c, i) => {
    const x = chartPadX + (cumulative.length <= 1 ? innerW / 2 : (i / (cumulative.length - 1)) * innerW)
    const y = chartPadY + innerH - (c / maxCum) * innerH
    return { x, y }
  })
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const areaD = `${pathD} L ${chartPadX + innerW} ${chartPadY + innerH} L ${chartPadX} ${chartPadY + innerH} Z`

  return (
    <div className="absolute" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
      <svg width={rect.w} height={rect.h} viewBox={`0 0 ${rect.w} ${rect.h}`} xmlns="http://www.w3.org/2000/svg">
        <path d={areaD} fill={labelColor} fillOpacity={0.13} />
        <path d={pathD} stroke={labelColor} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={2.5} fill={labelColor} />)}
        <text
          x={chartPadX}
          y={chartPadY - 2}
          fill={bodyColor}
          fontSize={10}
          fontFamily={bodyFamily}
          style={{ letterSpacing: '0.12em', textTransform: 'uppercase' }}
        >
          Cumulative Distance · {formatDistance(maxCum * 1000)} km
        </text>
      </svg>
    </div>
  )
}

function rect(x: number, y: number, w: number, h: number) {
  return { x, y, w, h }
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${d.getMonth() + 1}/${d.getDate()}`
}
