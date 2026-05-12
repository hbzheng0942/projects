import { useMemo, useState } from 'react'
import { Rnd } from 'react-rnd'
import { useStore } from '../../../store'
import { resolveMultiLayout } from '../../../templates/applyMultiTemplate'
import { MultiMapWidget } from './MultiMapWidget'
import { MultiTrailSvgWidget } from './MultiTrailSvgWidget'
import { MultiSlotView } from './MultiSlotView'
import { STYLE_PRESETS } from '../../../templates/presets'
import { formatDistance } from '../../../lib/format'
import {
  AlignmentGuidesOverlay,
  computeAlignmentGuides,
  type GuideRect,
} from './alignmentGuides'

/**
 * Grid Atlas: header hero/sub + N mini-cards (one per active activity).
 * Each mini-card shows that activity's own trail on a mini map (or photo
 * SVG) + the activity's distance label. Caps at 20 to preserve readability.
 */
export function GridAtlasCanvas() {
  const [alignmentGuides, setAlignmentGuides] = useState<ReturnType<typeof computeAlignmentGuides>>([])
  const canvasSize = useStore((s) => s.canvasSize)
  const activitySet = useStore((s) => s.activitySet)
  const assignments = useStore((s) => s.multiSlotAssignments)
  const editorMode = useStore((s) => s.editorMode)
  const presetId = useStore((s) => s.stylePresetId)
  const trailColor = useStore((s) => s.trailStyle.color)
  const fontColor = useStore((s) => s.fontColor)
  const showActivityMeta = useStore((s) => s.showActivityMeta)
  const preset = STYLE_PRESETS[presetId]
  const labelColor = fontColor ?? trailColor

  const MAX_ITEMS = 20

  const advancedMode = useStore((s) => s.advancedMode)
  const canvasZoom = useStore((s) => s.canvasZoom)
  const slotOverrides = useStore((s) => s.slotOverrides)
  const setSlotOverride = useStore((s) => s.setSlotOverride)

  const layout = useMemo(
    () => resolveMultiLayout('grid_atlas', canvasSize),
    [canvasSize],
  )

  if (!activitySet) return null

  const active = activitySet.activities.filter(
    (a) => activitySet.activeIds.includes(a.id) && a.data && !a.parseError,
  )

  if (active.length === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center font-headline text-on-surface-variant">
        No active trails
      </div>
    )
  }

  const pageSlice = active.slice(0, MAX_ITEMS)

  // Grid region = everything below the hero band (sec-1 sits just below hero)
  const headerBottom = Math.max(
    ...Object.values(layout).map((r) => r.px.y + r.px.h),
  )
  const gridY = headerBottom + Math.round(canvasSize.height * 0.02)
  const gridH = canvasSize.height - gridY - Math.round(canvasSize.height * 0.04)
  const gridX = Math.round(canvasSize.width * 0.04)
  const gridW = canvasSize.width - 2 * gridX

  const n = pageSlice.length
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : n <= 16 ? 4 : 5
  const rows = Math.ceil(n / cols)
  const gap = 8
  const cellW = Math.floor((gridW - gap * (cols - 1)) / cols)
  const labelBand = Math.max(14, Math.min(26, Math.round(cellW * 0.09)))
  const labelFontPx = Math.max(8, Math.min(13, Math.round(labelBand * 0.42)))
  const cellH = Math.floor((gridH - gap * (rows - 1)) / rows)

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
  pageSlice.forEach((_, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const slotId = `grid-${i}`
    const ov = slotOverrides[slotId]
    guideRects[slotId] = {
      x: ov?.x ?? gridX + col * (cellW + gap),
      y: ov?.y ?? gridY + row * (cellH + gap),
      w: ov?.width ?? cellW,
      h: ov?.height ?? cellH,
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
      {/* Header slots (hero + aggregate) */}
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

      {/* Grid of mini-cards */}
      {pageSlice.map((rec, i) => {
        const col = i % cols
        const row = Math.floor(i / cols)
        const defaultCellX = gridX + col * (cellW + gap)
        const defaultCellY = gridY + row * (cellH + gap)
        const slotId = `grid-${i}`
        const ov = slotOverrides[slotId]
        const cellX = ov?.x ?? defaultCellX
        const cellY = ov?.y ?? defaultCellY
        const finalCellW = ov?.width ?? cellW
        const finalCellH = ov?.height ?? cellH
        const finalMapH = showActivityMeta ? Math.max(40, finalCellH - labelBand) : finalCellH

        const cellBody = (
          <div
            className="w-full h-full rounded-[10px] overflow-hidden relative"
            style={{ background: preset.typography.onSurfaceColor + '14' }}
          >
            {editorMode === 'map' ? (
              <MultiMapWidget
                slotId={slotId}
                px={{ x: 0, y: 0, w: finalCellW, h: finalMapH }}
                activities={[rec]}
                activeIds={[rec.id]}
              />
            ) : (
              <MultiTrailSvgWidget
                px={{ x: 0, y: 0, w: finalCellW, h: finalMapH }}
                activities={[rec]}
                activeIds={[rec.id]}
              />
            )}
            {showActivityMeta && (
              <div
                className="absolute left-0 right-0 bottom-0 flex items-center justify-between px-2 font-headline"
                style={{
                  height: labelBand,
                  fontSize: labelFontPx,
                  color: labelColor,
                  background: metaBandBackground(labelColor),
                  lineHeight: 1,
                  letterSpacing: 0,
                }}
              >
                <span className="truncate">{formatDate(rec.startTime)}</span>
                <span style={{ fontWeight: 650 }}>
                  {rec.data
                    ? `${formatDistance(rec.data.summary.distance)} km`
                    : '—'}
                </span>
              </div>
            )}
          </div>
        )

        if (advancedMode) {
          return (
            <Rnd
              key={slotId}
              position={{ x: cellX, y: cellY }}
              size={{ width: finalCellW, height: finalCellH }}
              scale={canvasZoom}
              onDragStop={(_, d) => {
                clearAlignmentGuides()
                setSlotOverride(slotId, { x: d.x, y: d.y })
              }}
              onDrag={(_, d) => showAlignmentGuides(slotId, {
                x: d.x,
                y: d.y,
                w: finalCellW,
                h: finalCellH,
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
              minWidth={80}
              minHeight={60}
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
            style={{ left: cellX, top: cellY, width: finalCellW, height: finalCellH }}
          >
            {cellBody}
          </div>
        )
      })}

      {advancedMode && (
        <AlignmentGuidesOverlay guides={alignmentGuides} canvas={canvasSize} />
      )}
    </>
  )
}

function metaBandBackground(color: string): string {
  const rgb = parseColor(color)
  if (!rgb) return 'rgba(255,255,255,0.08)'
  const luminance = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255
  return luminance > 0.55 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.08)'
}

function parseColor(color: string): { r: number; g: number; b: number } | null {
  const hex = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hex) {
    const raw = hex[1].length === 3
      ? hex[1].split('').map((c) => c + c).join('')
      : hex[1]
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
    }
  }
  const rgb = color.trim().match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i)
  if (!rgb) return null
  return {
    r: Number(rgb[1]),
    g: Number(rgb[2]),
    b: Number(rgb[3]),
  }
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${d.getMonth() + 1}/${d.getDate()}`
}
