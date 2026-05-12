import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Rnd } from 'react-rnd'
import { useStore } from '../../../store'
import { resolveMultiLayout } from '../../../templates/applyMultiTemplate'
import { MULTI_TEMPLATES } from '../../../templates/multiTemplates'
import { MultiMapWidget } from './MultiMapWidget'
import { MultiTrailSvgWidget } from './MultiTrailSvgWidget'
import { MultiSlotView } from './MultiSlotView'
import { SplitPanelMap } from './SplitPanelMap'
import { GridAtlasCanvas } from './GridAtlasCanvas'
import { TimelineRibbon } from './TimelineRibbon'
import { DynamicMultiTemplateCanvas } from './DynamicMultiTemplateCanvas'
import { WatermarkOverlay } from './WatermarkOverlay'
import {
  AlignmentGuidesOverlay,
  computeAlignmentGuides,
  type GuideRect,
} from './alignmentGuides'
import {
  computeUnionBounds,
  bboxDiagonalKm,
} from '../../../lib/activitySetAggregates'
import { SPLIT_PANEL_THRESHOLD_KM } from '../../../lib/constants'
import type { ResolvedLayout } from '../../../templates/types'

const DYNAMIC_TEMPLATES = new Set([
  'grid_atlas',
  'timeline_ribbon',
  'cinematic_band',
  'atlas_wall',
  'contour_columns',
  'signal_cards',
  'elevation_story',
  'route_radar',
  'twin_panorama',
  'chrono_columns',
  'summit_board',
  'ledger_focus',
])

export function MultiCanvas() {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 })
  const [alignmentGuides, setAlignmentGuides] = useState<ReturnType<typeof computeAlignmentGuides>>([])

  const canvasSize = useStore((s) => s.canvasSize)
  const canvasZoom = useStore((s) => s.canvasZoom)
  const setCanvasZoom = useStore((s) => s.setCanvasZoom)
  const background = useStore((s) => s.background)
  const editorMode = useStore((s) => s.editorMode)
  const layoutTemplate = useStore((s) => s.layoutTemplate)
  const activitySet = useStore((s) => s.activitySet)
  const assignments = useStore((s) => s.multiSlotAssignments)
  const splitPanelAuto = useStore((s) => s.splitPanelAuto)
  const setSplitPanelAuto = useStore((s) => s.setSplitPanelAuto)
  const advancedMode = useStore((s) => s.advancedMode)
  const slotOverrides = useStore((s) => s.slotOverrides)
  const setSlotOverride = useStore((s) => s.setSlotOverride)
  const hiddenSlotIds = useStore((s) => s.hiddenSlotIds)
  const hideSlot = useStore((s) => s.hideSlot)
  const selectedSlotIds = useStore((s) => s.selectedSlotIds)
  const setSelectedSlotIds = useStore((s) => s.setSelectedSlotIds)
  const trailColor = useStore((s) => s.trailStyle.color)
  const fontColor = useStore((s) => s.fontColor)

  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      setContainerSize({ w: width, h: height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (containerSize.w === 0 || containerSize.h === 0) return
    const pad = 80
    const scaleX = (containerSize.w - pad) / canvasSize.width
    const scaleY = (containerSize.h - pad) / canvasSize.height
    setCanvasZoom(Math.max(Math.min(scaleX, scaleY, 1), 0.1))
  }, [containerSize, canvasSize.width, canvasSize.height, setCanvasZoom])

  // Auto split-panel only for unified_canvas map mode.
  const shouldAutoSplit = useMemo(() => {
    if (editorMode !== 'map' || layoutTemplate !== 'unified_canvas') return false
    if (!activitySet) return false
    const bounds = computeUnionBounds(activitySet.activities, activitySet.activeIds)
    if (!bounds) return false
    return bboxDiagonalKm(bounds) > SPLIT_PANEL_THRESHOLD_KM
  }, [activitySet, editorMode, layoutTemplate])

  useEffect(() => {
    if (shouldAutoSplit !== splitPanelAuto) setSplitPanelAuto(shouldAutoSplit)
  }, [shouldAutoSplit, splitPanelAuto, setSplitPanelAuto])

  const isStatic = !DYNAMIC_TEMPLATES.has(layoutTemplate)
  const labelColor = fontColor ?? trailColor
  const maxActivities = MULTI_TEMPLATES[layoutTemplate].maxActivities
  const activeCount = useMemo(() => {
    if (!activitySet) return 0
    return activitySet.activities.filter(
      (a) => activitySet.activeIds.includes(a.id) && a.data && !a.parseError,
    ).length
  }, [activitySet])

  const baseLayout = useMemo(
    () => (isStatic ? resolveMultiLayout(layoutTemplate, canvasSize) : null),
    [isStatic, layoutTemplate, canvasSize],
  )

  const effectiveLayout: ResolvedLayout | null = useMemo(() => {
    if (!baseLayout) return null
    const out: ResolvedLayout = {}
    for (const [id, resolved] of Object.entries(baseLayout)) {
      const ov = slotOverrides[id]
      if (!ov) { out[id] = resolved; continue }
      out[id] = {
        ...resolved,
        px: {
          x: ov.x ?? resolved.px.x,
          y: ov.y ?? resolved.px.y,
          w: ov.width ?? resolved.px.w,
          h: ov.height ?? resolved.px.h,
        },
      }
    }
    return out
  }, [baseLayout, slotOverrides])

  const handleSlotClick = useCallback(
    (slotId: string, e: React.MouseEvent) => {
      e.stopPropagation()
      setSelectedSlotIds([slotId])
    },
    [setSelectedSlotIds],
  )

  const guideRects = useMemo(() => {
    const rects: Record<string, GuideRect> = {}
    if (!effectiveLayout) return rects
    for (const [id, resolved] of Object.entries(effectiveLayout)) {
      if (hiddenSlotIds.includes(id)) continue
      rects[id] = resolved.px
    }
    return rects
  }, [effectiveLayout, hiddenSlotIds])

  const showAlignmentGuides = useCallback(
    (id: string, rect: GuideRect) => {
      setAlignmentGuides(computeAlignmentGuides(id, rect, guideRects, canvasSize))
    },
    [canvasSize, guideRects],
  )

  const clearAlignmentGuides = useCallback(() => setAlignmentGuides([]), [])

  const bgOpacity = background.opacity ?? 1
  let bgStyle: React.CSSProperties = {}
  if (background.type === 'solid') {
    bgStyle.backgroundColor = background.solidColor
    bgStyle.opacity = bgOpacity
  } else if (background.type === 'gradient') {
    bgStyle.background = `linear-gradient(${background.gradientAngle}deg, ${background.gradientColors[0]}, ${background.gradientColors[1]})`
    bgStyle.opacity = bgOpacity
  }

  return (
    <div
      ref={wrapperRef}
      className="absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      <div
        className="relative shrink-0"
        style={{
          width: canvasSize.width * canvasZoom,
          height: canvasSize.height * canvasZoom,
        }}
      >
        <div
          id="card-canvas"
          className="relative overflow-hidden"
          style={{
            width: canvasSize.width,
            height: canvasSize.height,
            transform: `scale(${canvasZoom})`,
            transformOrigin: 'top left',
            boxShadow: '0 0 80px rgba(0,0,0,0.9)',
            ...bgStyle,
          }}
          onClick={() => setSelectedSlotIds([])}
        >
          {background.type === 'image' && background.imageUrl && (() => {
            const crop = background.imageCrop ?? { x: 0.5, y: 0.5, scale: 1 }
            return (
              <div className="absolute inset-0 overflow-hidden" style={{ opacity: bgOpacity }}>
                <img
                  src={background.imageUrl}
                  alt=""
                  className="absolute w-full h-full"
                  style={{
                    objectFit: 'cover',
                    objectPosition: `${crop.x * 100}% ${crop.y * 100}%`,
                    transform: crop.scale !== 1 ? `scale(${crop.scale})` : undefined,
                    transformOrigin: `${crop.x * 100}% ${crop.y * 100}%`,
                    filter: `brightness(${100 + background.adjustments.brightness}%) contrast(${100 + background.adjustments.contrast}%) blur(${background.adjustments.blur}px)`,
                    pointerEvents: 'none',
                    userSelect: 'none',
                  }}
                  draggable={false}
                />
              </div>
            )
          })()}

          {(background.vignette ?? 0) > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse at 50% 50%, transparent ${Math.round((1 - (background.vignette ?? 0)) * 55)}%, rgba(0,0,0,${((background.vignette ?? 0) * 0.9).toFixed(2)}) 100%)`,
                zIndex: 1,
              }}
            />
          )}

          {/* Static slotted templates (all multi layouts except grid_atlas / timeline_ribbon) */}
          {isStatic && effectiveLayout && activitySet && (
            <>
              {Object.entries(effectiveLayout).map(([id, resolved]) => {
              if (hiddenSlotIds.includes(id)) return null
              const isMapSlot = resolved.slot.role === 'map'

              // Map slot renderer
              const mapContent = (px: { x: number; y: number; w: number; h: number }, embedded = false) => {
                if (editorMode === 'map') {
                  return splitPanelAuto ? (
                    <SplitPanelMap
                      px={px}
                      activities={activitySet.activities}
                      activeIds={activitySet.activeIds}
                    />
                  ) : (
                    <MultiMapWidget
                      slotId="unified-map"
                      px={px}
                      activities={activitySet.activities}
                      activeIds={activitySet.activeIds}
                    />
                  )
                }
                return (
                  <MultiTrailSvgWidget
                    px={px}
                    activities={activitySet.activities}
                    activeIds={activitySet.activeIds}
                    embedded={embedded}
                    composition="unified"
                  />
                )
              }

              if (isMapSlot) {
                if (advancedMode) {
                  const isPhoto = editorMode === 'photo'
                  const isMapSelected = selectedSlotIds.includes(id)
                  const handleStyle: React.CSSProperties = {
                    width: 12, height: 12, borderRadius: '50%',
                    background: 'rgba(255,255,255,0.85)',
                    border: '2px solid rgba(0,0,0,0.5)',
                    boxShadow: '0 0 4px rgba(0,0,0,0.5)',
                  }
                  const hiddenHandle: React.CSSProperties = { opacity: 0, pointerEvents: 'none' }
                  return (
                    <Rnd
                      key={id}
                      position={{ x: resolved.px.x, y: resolved.px.y }}
                      size={{ width: resolved.px.w, height: resolved.px.h }}
                      scale={canvasZoom}
                      lockAspectRatio={isPhoto}
                      onDragStop={(_, d) => {
                        clearAlignmentGuides()
                        setSlotOverride(id, { x: d.x, y: d.y })
                      }}
                      onDrag={(_, d) => showAlignmentGuides(id, {
                        x: d.x,
                        y: d.y,
                        w: resolved.px.w,
                        h: resolved.px.h,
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
                      onMouseDown={(e) => handleSlotClick(id, e as unknown as React.MouseEvent)}
                      onClick={(e: React.MouseEvent) => e.stopPropagation()}
                      minWidth={80}
                      minHeight={80}
                      style={{ zIndex: 0 }}
                      resizeHandleStyles={isPhoto ? (isMapSelected ? {
                        bottomRight: handleStyle, bottomLeft: handleStyle,
                        topRight: handleStyle, topLeft: handleStyle,
                        bottom: { ...handleStyle, borderRadius: 4, width: 24, height: 8 },
                        top: { ...handleStyle, borderRadius: 4, width: 24, height: 8 },
                        right: { ...handleStyle, borderRadius: 4, width: 8, height: 24 },
                        left: { ...handleStyle, borderRadius: 4, width: 8, height: 24 },
                      } : {
                        bottomRight: hiddenHandle, bottomLeft: hiddenHandle,
                        topRight: hiddenHandle, topLeft: hiddenHandle,
                        bottom: hiddenHandle, top: hiddenHandle,
                        right: hiddenHandle, left: hiddenHandle,
                      }) : undefined}
                    >
                      {mapContent({ x: 0, y: 0, w: resolved.px.w, h: resolved.px.h }, true)}
                    </Rnd>
                  )
                }
                return (
                  <div key={id}>
                    {mapContent(resolved.px)}
                  </div>
                )
              }

              // Metric slot
              const isSelected = selectedSlotIds.includes(id)
              if (advancedMode) {
                return (
                  <Rnd
                    key={id}
                    position={{ x: resolved.px.x, y: resolved.px.y }}
                    size={{ width: resolved.px.w, height: resolved.px.h }}
                    scale={canvasZoom}
                    onDragStop={(_, d) => {
                      clearAlignmentGuides()
                      setSlotOverride(id, { x: d.x, y: d.y })
                    }}
                    onDrag={(_, d) => showAlignmentGuides(id, {
                      x: d.x,
                      y: d.y,
                      w: resolved.px.w,
                      h: resolved.px.h,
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
                    onMouseDown={(e) => handleSlotClick(id, e as unknown as React.MouseEvent)}
                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    minWidth={60}
                    minHeight={40}
                    style={{ zIndex: 1 }}
                  >
                    <MultiSlotView
                      resolved={{ ...resolved, px: { x: 0, y: 0, w: resolved.px.w, h: resolved.px.h } }}
                      assignment={assignments[id] ?? null}
                      isSelected={isSelected}
                      onSelect={(e) => handleSlotClick(id, e)}
                      embedded
                    />
                    {isSelected && (
                      <button
                        title="Remove slot"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); hideSlot(id) }}
                        style={{
                          position: 'absolute', top: -10, right: -10,
                          width: 20, height: 20, borderRadius: '50%',
                          background: '#EF4444', border: '1.5px solid #fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          cursor: 'pointer', zIndex: 10,
                        }}
                      >
                        <span className="material-symbols-outlined text-white" style={{ fontSize: 12 }}>close</span>
                      </button>
                    )}
                  </Rnd>
                )
              }
              return (
                <MultiSlotView
                  key={id}
                  resolved={resolved}
                  assignment={assignments[id] ?? null}
                  isSelected={false}
                  onSelect={() => {}}
                />
              )
              })}
            </>
          )}

          {layoutTemplate === 'grid_atlas' && <GridAtlasCanvas />}

          {layoutTemplate === 'timeline_ribbon' && <TimelineRibbon />}

          {!isStatic && layoutTemplate !== 'grid_atlas' && layoutTemplate !== 'timeline_ribbon' && (
            <DynamicMultiTemplateCanvas />
          )}

          {advancedMode && (
            <AlignmentGuidesOverlay guides={alignmentGuides} canvas={canvasSize} />
          )}
          <WatermarkOverlay />
        </div>
        {activitySet && maxActivities && activeCount > maxActivities && (
          <div
            className="absolute right-0 rounded-full border border-white/10 bg-black/55 px-3 py-1 font-headline backdrop-blur-md"
            style={{ top: -34, color: labelColor, fontSize: 12 }}
          >
            layout cap {maxActivities}
          </div>
        )}
      </div>
    </div>
  )
}
