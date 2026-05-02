import { useMemo, useState } from 'react'
import { Rnd } from 'react-rnd'
import { useStore } from '../../../store'
import { resolveMultiLayout } from '../../../templates/applyMultiTemplate'
import { MultiMapWidget } from './MultiMapWidget'
import { MultiTrailSvgWidget } from './MultiTrailSvgWidget'
import { MultiSlotView } from './MultiSlotView'
import { STYLE_PRESETS } from '../../../templates/presets'
import { formatDistance } from '../../../lib/format'

/**
 * Grid Atlas: header hero/sub + N mini-cards (one per active activity).
 * Each mini-card shows that activity's own trail on a mini map (or photo
 * SVG) + the activity's distance label. Paginates at 20/page for sets >50.
 */
export function GridAtlasCanvas() {
  const canvasSize = useStore((s) => s.canvasSize)
  const activitySet = useStore((s) => s.activitySet)
  const assignments = useStore((s) => s.multiSlotAssignments)
  const editorMode = useStore((s) => s.editorMode)
  const presetId = useStore((s) => s.stylePresetId)
  const trailColor = useStore((s) => s.trailStyle.color)
  const fontColor = useStore((s) => s.fontColor)
  const preset = STYLE_PRESETS[presetId]
  const labelColor = fontColor ?? trailColor

  const [page, setPage] = useState(0)
  const PAGE_SIZE = 20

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

  const totalPages = Math.ceil(active.length / PAGE_SIZE)
  const safePage = Math.min(page, totalPages - 1)
  const pageSlice = active.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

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
  const labelBand = Math.max(18, Math.round(cellW * 0.12))
  const cellH = Math.floor((gridH - gap * (rows - 1)) / rows)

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
              onDragStop={(_, d) => setSlotOverride(id, { x: d.x, y: d.y })}
              onResizeStop={(_, __, ref, ___, pos) =>
                setSlotOverride(id, {
                  x: pos.x, y: pos.y,
                  width: ref.offsetWidth, height: ref.offsetHeight,
                })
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
        const slotId = `grid-${safePage}-${i}`
        const ov = slotOverrides[slotId]
        const cellX = ov?.x ?? defaultCellX
        const cellY = ov?.y ?? defaultCellY
        const finalCellW = ov?.width ?? cellW
        const finalCellH = ov?.height ?? cellH
        const finalMapH = Math.max(40, finalCellH - labelBand)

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
            <div
              className="absolute left-0 right-0 bottom-0 flex items-center justify-between px-2 font-headline"
              style={{
                height: labelBand,
                fontSize: Math.max(9, Math.round(labelBand * 0.5)),
                color: labelColor,
                background: 'rgba(0,0,0,0.35)',
                lineHeight: 1,
              }}
            >
              <span className="truncate">{formatDate(rec.startTime)}</span>
              <span style={{ fontWeight: 700 }}>
                {rec.data
                  ? `${formatDistance(rec.data.summary.distance)} km`
                  : '—'}
              </span>
            </div>
          </div>
        )

        if (advancedMode) {
          return (
            <Rnd
              key={slotId}
              position={{ x: cellX, y: cellY }}
              size={{ width: finalCellW, height: finalCellH }}
              scale={canvasZoom}
              onDragStop={(_, d) => setSlotOverride(slotId, { x: d.x, y: d.y })}
              onResizeStop={(_, __, ref, ___, pos) =>
                setSlotOverride(slotId, {
                  x: pos.x, y: pos.y,
                  width: ref.offsetWidth, height: ref.offsetHeight,
                })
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

      {/* Page indicator (only if >1 page) */}
      {totalPages > 1 && (
        <div
          className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2 font-headline"
          style={{
            bottom: Math.round(canvasSize.height * 0.015),
            fontSize: Math.max(10, Math.round(canvasSize.height * 0.015)),
            color: labelColor,
            zIndex: 2,
          }}
        >
          <button
            className="px-2 py-0.5 rounded bg-black/30 disabled:opacity-40"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
          >
            ‹
          </button>
          <span>
            {safePage + 1} / {totalPages}
          </span>
          <button
            className="px-2 py-0.5 rounded bg-black/30 disabled:opacity-40"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage === totalPages - 1}
          >
            ›
          </button>
        </div>
      )}
    </>
  )
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${d.getMonth() + 1}/${d.getDate()}`
}
