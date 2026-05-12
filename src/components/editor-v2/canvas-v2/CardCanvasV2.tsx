import { useRef, useEffect, useState, useMemo, useCallback } from 'react'
import { Rnd } from 'react-rnd'
import { useStore } from '../../../store'
import { TEMPLATES } from '../../../templates/templates'
import { resolveLayout } from '../../../templates/applyTemplate'
import { computeAlignment } from './selection'
import type { AlignOp } from './selection'
import { AlignmentToolbar } from './AlignmentToolbar'
import { MapWidgetV2 } from './MapWidgetV2'
import { TrailSvgWidget } from './TrailSvgWidget'
import { SlotView } from './SlotView'
import { WatermarkOverlay } from './WatermarkOverlay'
import {
  AlignmentGuidesOverlay,
  computeAlignmentGuides,
  type GuideRect,
} from './alignmentGuides'
import type { ResolvedLayout } from '../../../templates/types'

export function CardCanvasV2() {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 })
  const [alignmentGuides, setAlignmentGuides] = useState<ReturnType<typeof computeAlignmentGuides>>([])

  const canvasSize = useStore((s) => s.canvasSize)
  const canvasZoom = useStore((s) => s.canvasZoom)
  const setCanvasZoom = useStore((s) => s.setCanvasZoom)
  const background = useStore((s) => s.background)
  const templateId = useStore((s) => s.templateId)
  const slotAssignments = useStore((s) => s.slotAssignments)
  const advancedMode = useStore((s) => s.advancedMode)
  const slotOverrides = useStore((s) => s.slotOverrides)
  const selectedSlotIds = useStore((s) => s.selectedSlotIds)
  const editorMode = useStore((s) => s.editorMode)
  const setSelectedSlotIds = useStore((s) => s.setSelectedSlotIds)
  const toggleSelectedSlotId = useStore((s) => s.toggleSelectedSlotId)
  const setSlotOverride = useStore((s) => s.setSlotOverride)
  const hiddenSlotIds = useStore((s) => s.hiddenSlotIds)
  const hideSlot = useStore((s) => s.hideSlot)

  // Measure container via ResizeObserver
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

  // Auto-fit zoom
  useEffect(() => {
    if (containerSize.w === 0 || containerSize.h === 0) return
    const pad = 80
    const scaleX = (containerSize.w - pad) / canvasSize.width
    const scaleY = (containerSize.h - pad) / canvasSize.height
    setCanvasZoom(Math.max(Math.min(scaleX, scaleY, 1), 0.1))
  }, [containerSize, canvasSize.width, canvasSize.height, setCanvasZoom])

  // Resolve template → absolute pixel layout
  const baseLayout: ResolvedLayout = useMemo(
    () => resolveLayout(TEMPLATES[templateId], canvasSize),
    [templateId, canvasSize],
  )

  // Merge overrides into effective layout
  const effectiveLayout: ResolvedLayout = useMemo(() => {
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

  const slots = TEMPLATES[templateId].layouts[canvasSize.preset].slots

  const guideRects = useMemo(() => {
    const rects: Record<string, GuideRect> = {}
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

  const handleSlotClick = useCallback(
    (slotId: string, e: React.MouseEvent) => {
      e.stopPropagation()
      if (advancedMode) {
        toggleSelectedSlotId(slotId, e.shiftKey)
      } else {
        setSelectedSlotIds([slotId])
      }
    },
    [advancedMode, toggleSelectedSlotId, setSelectedSlotIds],
  )

  const handleAlign = useCallback(
    (op: AlignOp) => {
      const overrides = computeAlignment(op, selectedSlotIds, effectiveLayout)
      for (const [id, rect] of Object.entries(overrides)) {
        setSlotOverride(id, { x: rect.x, y: rect.y, width: rect.w, height: rect.h })
      }
    },
    [selectedSlotIds, effectiveLayout, setSlotOverride],
  )

  // Background style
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
    <div ref={wrapperRef} className="absolute inset-0 flex items-center justify-center overflow-hidden">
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
          {/* Background image with pan/zoom crop */}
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

          {/* Vignette overlay — rendered above background, below content */}
          {(background.vignette ?? 0) > 0 && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse at 50% 50%, transparent ${Math.round((1 - (background.vignette ?? 0)) * 55)}%, rgba(0,0,0,${((background.vignette ?? 0) * 0.9).toFixed(2)}) 100%)`,
                zIndex: 1,
              }}
            />
          )}

          {/* AlignmentToolbar — shown when 2+ slots selected in advanced mode */}
          {advancedMode && selectedSlotIds.length >= 2 && (
            <AlignmentToolbar onAlign={handleAlign} canDistribute={selectedSlotIds.length >= 3} />
          )}

          {/* Render each slot */}
          {slots.map((slot) => {
            const resolved = effectiveLayout[slot.id]
            if (!resolved) return null
            if (hiddenSlotIds.includes(slot.id)) return null

            if (slot.role === 'map') {
              if (advancedMode) {
                const isPhoto = editorMode === 'photo'
                const isMapSelected = selectedSlotIds.includes(slot.id)
                const handleStyle: React.CSSProperties = {
                  width: 12, height: 12, borderRadius: '50%',
                  background: 'rgba(255,255,255,0.85)',
                  border: '2px solid rgba(0,0,0,0.5)',
                  boxShadow: '0 0 4px rgba(0,0,0,0.5)',
                }
                const hiddenHandle: React.CSSProperties = { opacity: 0, pointerEvents: 'none' }
                return (
                  <Rnd
                    key={slot.id}
                    position={{ x: resolved.px.x, y: resolved.px.y }}
                    size={{ width: resolved.px.w, height: resolved.px.h }}
                    scale={canvasZoom}
                    lockAspectRatio={isPhoto}
                    onDragStop={(_, d) =>
                      { clearAlignmentGuides(); setSlotOverride(slot.id, { x: d.x, y: d.y }) }
                    }
                    onDrag={(_, d) => showAlignmentGuides(slot.id, {
                      x: d.x,
                      y: d.y,
                      w: resolved.px.w,
                      h: resolved.px.h,
                    })}
                    onResize={(_, __, ref, ___, pos) => showAlignmentGuides(slot.id, {
                      x: pos.x,
                      y: pos.y,
                      w: ref.offsetWidth,
                      h: ref.offsetHeight,
                    })}
                    onResizeStop={(_, __, ref, ___, pos) =>
                      { clearAlignmentGuides(); setSlotOverride(slot.id, {
                        x: pos.x, y: pos.y,
                        width: ref.offsetWidth, height: ref.offsetHeight,
                      }) }
                    }
                    onMouseDown={(e) => handleSlotClick(slot.id, e as unknown as React.MouseEvent)}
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
                    {isPhoto
                      ? <TrailSvgWidget px={{ x: 0, y: 0, w: resolved.px.w, h: resolved.px.h }} embedded />
                      : <MapWidgetV2 px={{ x: 0, y: 0, w: resolved.px.w, h: resolved.px.h }} />}
                  </Rnd>
                )
              }
              return editorMode === 'map'
                ? <MapWidgetV2 key={slot.id} px={resolved.px} />
                : <TrailSvgWidget key={slot.id} px={resolved.px} />
            }

            const assignment = slotAssignments[slot.id] ?? null
            const isSelected = selectedSlotIds.includes(slot.id)

            if (advancedMode) {
              return (
                <Rnd
                  key={slot.id}
                  position={{ x: resolved.px.x, y: resolved.px.y }}
                  size={{ width: resolved.px.w, height: resolved.px.h }}
                  scale={canvasZoom}
                  onDragStop={(_, d) =>
                    { clearAlignmentGuides(); setSlotOverride(slot.id, { x: d.x, y: d.y }) }
                  }
                  onDrag={(_, d) => showAlignmentGuides(slot.id, {
                    x: d.x,
                    y: d.y,
                    w: resolved.px.w,
                    h: resolved.px.h,
                  })}
                  onResize={(_, __, ref, ___, pos) => showAlignmentGuides(slot.id, {
                    x: pos.x,
                    y: pos.y,
                    w: ref.offsetWidth,
                    h: ref.offsetHeight,
                  })}
                  onResizeStop={(_, __, ref, ___, pos) =>
                    { clearAlignmentGuides(); setSlotOverride(slot.id, {
                      x: pos.x, y: pos.y,
                      width: ref.offsetWidth, height: ref.offsetHeight,
                    }) }
                  }
                  onMouseDown={(e) => handleSlotClick(slot.id, e as unknown as React.MouseEvent)}
                  minWidth={60}
                  minHeight={40}
                  style={{ zIndex: 1 }}
                >
                  <SlotView
                    resolved={{ ...resolved, px: { x: 0, y: 0, w: resolved.px.w, h: resolved.px.h } }}
                    assignment={assignment}
                    isSelected={isSelected}
                    embedded
                    onSelect={(e) => handleSlotClick(slot.id, e)}
                  />
                  {isSelected && (
                    <button
                      title="Remove slot"
                      onMouseDown={(e) => { e.stopPropagation() }}
                      onClick={(e) => { e.stopPropagation(); hideSlot(slot.id) }}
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
              <SlotView
                key={slot.id}
                resolved={resolved}
                assignment={assignment}
                isSelected={isSelected}
                onSelect={(e) => handleSlotClick(slot.id, e)}
              />
            )
          })}
          {advancedMode && (
            <AlignmentGuidesOverlay guides={alignmentGuides} canvas={canvasSize} />
          )}
          <WatermarkOverlay />
        </div>
      </div>
    </div>
  )
}
