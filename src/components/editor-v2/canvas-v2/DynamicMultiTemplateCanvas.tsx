import { useMemo, useState } from 'react'
import { Rnd } from 'react-rnd'
import { useStore } from '../../../store'
import { resolveMultiLayout } from '../../../templates/applyMultiTemplate'
import { MULTI_TEMPLATES } from '../../../templates/multiTemplates'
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

export function DynamicMultiTemplateCanvas() {
  const [alignmentGuides, setAlignmentGuides] = useState<ReturnType<typeof computeAlignmentGuides>>([])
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
  const showActivityMeta = useStore((s) => s.showActivityMeta)

  const maxActivities = MULTI_TEMPLATES[layoutTemplate].maxActivities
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

  const pageItems = active.slice(0, maxActivities ?? active.length)

  const headerLayout = remapDynamicHeaders(layoutTemplate, baseLayout, canvasSize)
  const blueprint = buildBlueprint(layoutTemplate, canvasSize, pageItems)

  const cumulative = pageItems.reduce<number[]>((acc, rec) => {
    const prev = acc[acc.length - 1] ?? 0
    acc.push(prev + ((rec.data?.summary.distance ?? 0) / 1000))
    return acc
  }, [])

  const guideRects: Record<string, GuideRect> = {}
  for (const [id, resolved] of Object.entries(headerLayout)) {
    const ov = slotOverrides[id]
    guideRects[id] = {
      x: ov?.x ?? resolved.px.x,
      y: ov?.y ?? resolved.px.y,
      w: ov?.width ?? resolved.px.w,
      h: ov?.height ?? resolved.px.h,
    }
  }
  for (const cell of blueprint.cells) {
    const slotId = `${layoutTemplate}-${cell.id}`
    const ov = slotOverrides[slotId]
    guideRects[slotId] = {
      x: ov?.x ?? cell.x,
      y: ov?.y ?? cell.y,
      w: ov?.width ?? cell.w,
      h: ov?.height ?? cell.h,
    }
  }

  function showAlignmentGuides(id: string, rect: GuideRect) {
    setAlignmentGuides(computeAlignmentGuides(id, rect, guideRects, canvasSize))
  }

  function clearAlignmentGuides() {
    setAlignmentGuides([])
  }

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
                  x: pos.x,
                  y: pos.y,
                  width: ref.offsetWidth,
                  height: ref.offsetHeight,
                })
                }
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
        const slotId = `${layoutTemplate}-${cell.id}`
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
          showActivityMeta,
        })

        if (advancedMode) {
          return (
            <Rnd
              key={slotId}
              position={{ x: finalX, y: finalY }}
              size={{ width: finalW, height: finalH }}
              scale={canvasZoom}
              onDragStop={(_, d) => {
                clearAlignmentGuides()
                setSlotOverride(slotId, { x: d.x, y: d.y })
              }}
              onDrag={(_, d) => showAlignmentGuides(slotId, {
                x: d.x,
                y: d.y,
                w: finalW,
                h: finalH,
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
                  x: pos.x,
                  y: pos.y,
                  width: ref.offsetWidth,
                  height: ref.offsetHeight,
                })
                }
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

      {advancedMode && (
        <AlignmentGuidesOverlay guides={alignmentGuides} canvas={canvasSize} />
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
      return buildAtlasWall(canvas, records)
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

function buildAtlasWall(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const cols = records.length <= 4 ? 2 : records.length <= 9 ? 3 : records.length <= 16 ? 4 : 5
  const rows = Math.ceil(records.length / cols)
  return buildGridBlueprint(canvas, records, cols, rows, 0.08, 0.26, 0.08, 'map-cards')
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
  const cells: CellRect[] = []
  const first = records[0]
  const count = records.length
  const featureH = Math.round(canvas.height * (count <= 8 ? 0.24 : count <= 14 ? 0.18 : 0.15))
  const featureW = count <= 5 ? w : Math.round(w * (count <= 12 ? 0.58 : 0.52))
  const sideCount = Math.min(2, Math.max(0, count - 1))
  const sideW = sideCount > 0 ? w - featureW - gap : 0
  const sideH = sideCount > 0 ? Math.floor((featureH - gap * (sideCount - 1)) / sideCount) : 0
  if (first) cells.push({ id: first.id, x, y, w: featureW, h: featureH, rec: first })
  records.slice(1, 1 + sideCount).forEach((rec, idx) => {
    cells.push({
      id: rec.id,
      x: x + featureW + gap,
      y: y + idx * (sideH + gap),
      w: sideW,
      h: sideH,
      rec,
    })
  })
  const remainder = records.slice(1 + sideCount)
  if (remainder.length > 0) {
    const gridY = y + featureH + Math.round(canvas.height * 0.03)
    const gridH = canvas.height - gridY - Math.round(canvas.height * 0.08)
    const cols = remainder.length <= 6 ? 3 : 4
    const rows = Math.ceil(remainder.length / cols)
    const cellW = Math.floor((w - gap * (cols - 1)) / cols)
    const cellH = Math.floor((gridH - gap * (rows - 1)) / rows)
    remainder.forEach((rec, idx) => {
      cells.push({
        id: rec.id,
        x: x + (idx % cols) * (cellW + gap),
        y: gridY + Math.floor(idx / cols) * (cellH + gap),
        w: cellW,
        h: cellH,
        rec,
      })
    })
  }
  return { bodyTop: y, mode: 'map-cards', cells }
}

function buildContourColumns(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.30)
  const w = canvas.width - x * 2
  const cols = records.length <= 8 ? 2 : records.length <= 14 ? 3 : 4
  const rows = Math.ceil(records.length / cols)
  const gapX = Math.round(canvas.width * 0.02)
  const gapY = Math.round(canvas.height * 0.022)
  const cellW = Math.floor((w - gapX * (cols - 1)) / cols)
  const bandH = canvas.height - y - Math.round(canvas.height * 0.10)
  const cellH = Math.floor((bandH - gapY * (rows - 1)) / rows)
  const stagger = Math.min(Math.round(canvas.height * 0.018), Math.round(cellH * 0.18))
  const cells = records.map((rec, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const shift = col % 2 === 1 ? stagger : 0
    return {
      id: rec.id,
      x: x + col * (cellW + gapX),
      y: y + row * (cellH + gapY) + shift,
      w: cellW,
      h: cellH,
      rec,
    }
  })
  return { bodyTop: y, mode: 'map-cards', cells }
}

function buildRouteRadar(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const cx = canvas.width / 2
  const cy = canvas.height * 0.45
  const count = records.length
  const compactness = count <= 8 ? 1 : count <= 12 ? 0.86 : count <= 16 ? 0.75 : 0.64
  const cellW = Math.round(canvas.width * 0.18 * compactness)
  const cellH = Math.round(canvas.height * 0.10 * compactness)
  const maxRx = Math.round(canvas.width * 0.34 - cellW / 2)
  const maxRy = Math.round(canvas.height * 0.25 - cellH / 2)
  const ringCount = count <= 8 ? 1 : count <= 16 ? 2 : 3
  const ringFractions =
    ringCount === 1 ? [0.72] :
    ringCount === 2 ? [0.46, 0.84] :
    [0.30, 0.58, 0.86]
  const ringCapacities = distributeRouteRadarRings(count, ringCount)
  const cells: CellRect[] = []
  let offset = 0

  ringCapacities.forEach((ringSize, ringIndex) => {
    if (ringSize <= 0) return
    const rx = Math.round(maxRx * ringFractions[ringIndex])
    const ry = Math.round(maxRy * ringFractions[ringIndex])
    const angleOffset = ringIndex % 2 === 0 ? -90 : -72
    for (let i = 0; i < ringSize; i += 1) {
      const rec = records[offset + i]
      const angle = (angleOffset + (360 / ringSize) * i) * (Math.PI / 180)
      const x = Math.round(cx + Math.cos(angle) * rx - cellW / 2)
      const y = Math.round(cy + Math.sin(angle) * ry - cellH / 2)
      cells.push({ id: rec.id, x, y, w: cellW, h: cellH, rec })
    }
    offset += ringSize
  })

  return { bodyTop: Math.round(canvas.height * 0.20), mode: 'trail-silhouettes', cells }
}

function distributeRouteRadarRings(count: number, ringCount: number) {
  if (ringCount === 1) return [count]
  if (ringCount === 2) {
    const inner = Math.min(6, Math.max(4, Math.round(count * 0.4)))
    return [inner, count - inner]
  }

  const inner = Math.min(6, Math.max(4, Math.round(count * 0.22)))
  const middle = Math.min(8, Math.max(6, Math.round(count * 0.32)))
  return [inner, middle, count - inner - middle]
}

function buildTwinPanorama(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const gap = Math.round(canvas.width * 0.014)
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.28)
  const w = canvas.width - x * 2
  const topCount = Math.max(1, Math.ceil(records.length / 2))
  const bottomCount = Math.max(1, records.length - topCount)
  const topH = Math.round(canvas.height * (records.length <= 10 ? 0.15 : records.length <= 16 ? 0.12 : 0.10))
  const bottomH = Math.round(canvas.height * (records.length <= 10 ? 0.22 : records.length <= 16 ? 0.16 : 0.13))
  const row2Y = y + topH + Math.round(canvas.height * 0.03)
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
  const cols = records.length <= 8 ? 3 : records.length <= 15 ? 4 : 5
  const rows = Math.ceil(records.length / cols)
  const gap = Math.round(canvas.width * 0.018)
  const colW = Math.floor((w - gap * (cols - 1)) / cols)
  const bandH = Math.round(canvas.height * 0.56)
  const cellH = Math.floor((bandH - gap * Math.max(0, rows - 1)) / rows)
  const stagger = Math.min(Math.round(canvas.height * 0.02), Math.round(cellH * 0.18))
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
        y: y + row * (cellH + gap) + (row % 2 === 0 ? oddShift : -oddShift),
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
  const count = records.length
  const featureW = Math.round(w * (count <= 10 ? 0.64 : 0.52))
  const featureH = Math.round(canvas.height * (count <= 10 ? 0.18 : count <= 16 ? 0.14 : 0.12))
  const featureX = x + Math.round((w - featureW) / 2)
  const midY = y + featureH + Math.round(canvas.height * 0.03)
  const midCount = Math.min(count - 1, count <= 10 ? 3 : 4)
  const midW = midCount > 0 ? Math.floor((w - gap * Math.max(0, midCount - 1)) / midCount) : 0
  const midH = Math.round(canvas.height * (count <= 10 ? 0.14 : 0.11))
  const baseY = midY + (midCount > 0 ? midH : 0) + Math.round(canvas.height * 0.025)
  const baseCount = Math.max(0, count - 1 - midCount)
  const baseCols = baseCount <= 8 ? 4 : 5
  const baseRows = baseCount > 0 ? Math.ceil(baseCount / baseCols) : 0
  const baseW = baseCount > 0 ? Math.floor((w - gap * (baseCols - 1)) / baseCols) : 0
  const baseH = baseCount > 0
    ? Math.floor((canvas.height - baseY - Math.round(canvas.height * 0.08) - gap * Math.max(0, baseRows - 1)) / baseRows)
    : 0
  return {
    bodyTop: y,
    mode: 'map-cards',
    cells: records.map((rec, i) => {
      if (i === 0) {
        return { id: rec.id, x: featureX, y, w: featureW, h: featureH, rec }
      }
      if (i <= midCount) {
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
      const idx = i - 1 - midCount
      return {
        id: rec.id,
        x: x + (idx % baseCols) * (baseW + gap),
        y: baseY + Math.floor(idx / baseCols) * (baseH + gap),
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
  const y = Math.round(canvas.height * 0.36)
  const w = canvas.width - x * 2
  const topCount = Math.min(records.length, records.length <= 8 ? 3 : 4)
  const bottomCount = Math.max(0, records.length - topCount)
  const topW = Math.floor((w - gap * Math.max(0, topCount - 1)) / Math.max(topCount, 1))
  const topH = Math.round(canvas.height * (records.length <= 10 ? 0.15 : records.length <= 16 ? 0.12 : 0.10))
  const chartY = y + topH + Math.round(canvas.height * 0.035)
  const chartH = Math.round(canvas.height * 0.12)
  const bottomY = chartY + chartH + Math.round(canvas.height * 0.03)
  const bottomCols = bottomCount <= 6 ? 3 : 4
  const bottomRows = bottomCount > 0 ? Math.ceil(bottomCount / bottomCols) : 0
  const bottomW = bottomCount > 0 ? Math.floor((w - gap * Math.max(0, bottomCols - 1)) / bottomCols) : 0
  const bottomH = bottomCount > 0
    ? Math.floor((canvas.height - bottomY - Math.round(canvas.height * 0.08) - gap * Math.max(0, bottomRows - 1)) / bottomRows)
    : 0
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
        x: x + (idx % bottomCols) * (bottomW + gap),
        y: bottomY + Math.floor(idx / bottomCols) * (bottomH + gap),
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
  const rows = records.length <= 8 ? 1 : records.length <= 14 ? 2 : 3
  const cols = Math.ceil(records.length / rows)
  const rowGap = Math.round(canvas.height * 0.022)
  const cellW = Math.floor((w - gap * Math.max(0, cols - 1)) / Math.max(cols, 1))
  const stripH = Math.round(canvas.height * (rows === 1 ? 0.20 : rows === 2 ? 0.31 : 0.39))
  const cellH = Math.floor((stripH - rowGap * Math.max(0, rows - 1)) / rows)
  return {
    bodyTop: y,
    mode: 'map-cards',
    chart: {
      x,
      y: y + rows * cellH + rowGap * Math.max(0, rows - 1) + Math.round(canvas.height * 0.05),
      w,
      h: Math.round(canvas.height * 0.16),
    },
    cells: records.map((rec, i) => ({
      id: rec.id,
      x: x + (i % cols) * (cellW + gap),
      y: y + Math.floor(i / cols) * (cellH + rowGap),
      w: cellW,
      h: cellH,
      rec,
    })),
  }
}

function buildLedgerFocus(canvas: { width: number; height: number }, records: ActivityRecord[]): DynamicBlueprint {
  const x = Math.round(canvas.width * 0.08)
  const y = Math.round(canvas.height * 0.36)
  const w = canvas.width - x * 2
  const gap = Math.round(canvas.height * 0.015)
  const cols = records.length <= 10 ? 1 : 2
  const colGap = Math.round(canvas.width * 0.03)
  const rows = Math.ceil(records.length / cols)
  const colW = Math.floor((w - colGap * (cols - 1)) / cols)
  const rowH = Math.floor((canvas.height - y - Math.round(canvas.height * 0.08) - gap * Math.max(0, rows - 1)) / rows)
  return {
    bodyTop: y,
    mode: 'ledger',
    cells: records.map((rec, i) => ({
      id: rec.id,
      x: x + (i % cols) * (colW + colGap),
      y: y + Math.floor(i / cols) * (rowH + gap),
      w: colW,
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
  showActivityMeta,
}: {
  mode: DynamicBlueprint['mode']
  editorMode: 'map' | 'photo'
  cell: CellRect
  labelColor: string
  preset: typeof STYLE_PRESETS[keyof typeof STYLE_PRESETS]
  finalW: number
  finalH: number
  slotId: string
  showActivityMeta: boolean
}) {
  const isSilhouette = mode === 'trail-silhouettes'
  const isLedger = mode === 'ledger'
  const isPhoto = editorMode === 'photo'
  const showMeta = showActivityMeta && !isSilhouette
  const mapBodyH = showMeta ? Math.max(40, finalH - Math.max(18, Math.round(finalH * 0.18))) : finalH
  const labelBand = finalH - mapBodyH
  const isPanorama = mode === 'panorama'
  const transparentCard = isSilhouette || isPhoto
  const cardBg = transparentCard ? 'transparent' : preset.typography.onSurfaceColor + '12'
  const labelBg = transparentCard ? 'transparent' : 'rgba(0,0,0,0.36)'
  const radius = transparentCard ? 0 : isPanorama ? 16 : 12

  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{ borderRadius: radius, background: cardBg }}
    >
      {isLedger ? (
        <>
          <div className="absolute inset-0">
            {editorMode === 'map' ? (
              <MultiMapWidget
                slotId={slotId}
                px={{ x: 0, y: 0, w: showMeta ? Math.round(finalW * 0.36) : finalW, h: finalH }}
                activities={[cell.rec]}
                activeIds={[cell.rec.id]}
              />
            ) : (
              <MultiTrailSvgWidget
                px={{ x: 0, y: 0, w: showMeta ? Math.round(finalW * 0.36) : finalW, h: finalH }}
                activities={[cell.rec]}
                activeIds={[cell.rec.id]}
              />
            )}
          </div>
          {showMeta && (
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
          )}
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
          {showMeta && (
            <div
              className="absolute left-0 right-0 bottom-0 flex items-center justify-between px-2 font-headline"
              style={{
                height: labelBand,
                fontSize: Math.max(8, Math.round(labelBand * 0.45)),
                color: labelColor,
                background: labelBg,
                lineHeight: 1,
                textShadow: isPhoto ? '0 1px 3px rgba(0,0,0,0.55)' : undefined,
              }}
            >
              <span className="truncate">{formatDate(cell.rec.startTime)}</span>
              <span style={{ fontWeight: 700 }}>
                {((cell.rec.data?.summary.distance ?? 0) / 1000).toFixed(1)}
              </span>
            </div>
          )}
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
