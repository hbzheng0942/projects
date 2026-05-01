import { useState, useCallback, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../../../store'

type TabId = 'image' | 'solid' | 'gradient'

function HexColorInput({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (hex: string) => void
  label?: string
}) {
  const [inputVal, setInputVal] = useState(value.replace('#', ''))
  const nativeRef = useRef<HTMLInputElement>(null)

  const parentHex = value.replace('#', '').toUpperCase()
  if (parentHex !== inputVal.toUpperCase() && parentHex.length === 6) {
    setInputVal(value.replace('#', ''))
  }

  function handleText(raw: string) {
    const cleaned = raw.replace(/[^0-9a-fA-F]/g, '').slice(0, 6)
    setInputVal(cleaned)
    if (cleaned.length === 6) onChange(`#${cleaned}`)
  }

  function handleNative(e: React.ChangeEvent<HTMLInputElement>) {
    const hex = e.target.value.replace('#', '')
    setInputVal(hex)
    onChange(e.target.value)
  }

  return (
    <div className="flex items-center gap-1">
      {label && (
        <span className="text-[9px] text-on-surface-variant uppercase font-headline w-10 shrink-0">{label}</span>
      )}
      <input
        ref={nativeRef}
        type="color"
        value={value.length === 7 ? value : '#000000'}
        onChange={handleNative}
        className="w-12 h-5 rounded-lg border border-white/10 cursor-pointer"
        title="Click to pick color"
      />
      <div className="flex items-center gap-1 bg-surface-container-highest rounded-md px-1 py-0.5 border border-white/10">
        <span className="text-[10px] text-on-surface-variant font-headline select-none">#</span>
        <input
          type="text"
          value={inputVal.toUpperCase()}
          onChange={(e) => handleText(e.target.value)}
          maxLength={6}
          placeholder="000000"
          className="flex-1 bg-transparent text-[10px] font-headline text-on-surface outline-none uppercase tracking-wider min-w-0 h-5"
        />
      </div>
    </div>
  )
}

// ─── Crop Dialog ────────────────────────────────────────────────────────────

interface CropState { x: number; y: number; scale: number }

/**
 * Full-screen crop dialog.
 * Shows the complete image; the canvas-ratio frame is overlaid.
 * Drag image to reposition. Zoom slider scales the crop area.
 *
 * x/y are object-position percentages (0..1, 0.5 = center).
 * Internally we work in image-pixel offsets so drag feels 1:1.
 */
function ImageCropDialog({
  imageUrl,
  initialCrop,
  aspectRatio,
  onConfirm,
  onCancel,
}: {
  imageUrl: string
  initialCrop: CropState
  /** canvas width / canvas height */
  aspectRatio: number
  onConfirm: (crop: CropState) => void
  onCancel: () => void
}) {
  const [crop, setCrop] = useState<CropState>(initialCrop)
  const containerRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const dragRef = useRef<{
    startX: number; startY: number
    originX: number; originY: number
  } | null>(null)

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  function getOverflow(scale: number): { ox: number; oy: number } {
    const img = imgRef.current
    const container = containerRef.current
    if (!img || !container || !img.naturalWidth) return { ox: 0, oy: 0 }
    const cw = container.clientWidth
    const ch = container.clientHeight
    const coverScale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * scale
    const displayW = img.naturalWidth * coverScale
    const displayH = img.naturalHeight * coverScale
    return { ox: Math.max(0, displayW - cw), oy: Math.max(0, displayH - ch) }
  }

  function handlePointerDown(e: React.PointerEvent) {
    e.preventDefault()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    dragRef.current = { startX: e.clientX, startY: e.clientY, originX: crop.x, originY: crop.y }
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return
    const { ox, oy } = getOverflow(crop.scale)
    // Dragging the image: positive dx = image moves right = window shifts left = x decreases
    const nx = ox > 0
      ? Math.max(0, Math.min(1, dragRef.current.originX - (e.clientX - dragRef.current.startX) / ox))
      : dragRef.current.originX
    const ny = oy > 0
      ? Math.max(0, Math.min(1, dragRef.current.originY - (e.clientY - dragRef.current.startY) / oy))
      : dragRef.current.originY
    setCrop((c) => ({ ...c, x: nx, y: ny }))
  }

  function handlePointerUp() { dragRef.current = null }

  function handleScaleChange(newScale: number) {
    // Re-clamp position so we don't end up out of bounds
    const img = imgRef.current
    const container = containerRef.current
    if (!img || !container || !img.naturalWidth) { setCrop((c) => ({ ...c, scale: newScale })); return }
    const cw = container.clientWidth
    const ch = container.clientHeight
    const coverScale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * newScale
    const ox = Math.max(0, img.naturalWidth * coverScale - cw)
    const oy = Math.max(0, img.naturalHeight * coverScale - ch)
    setCrop((c) => ({
      x: ox > 0 ? c.x : 0.5,
      y: oy > 0 ? c.y : 0.5,
      scale: newScale,
    }))
  }

  // Determine if there's any overflow to show drag hint
  const { ox, oy } = getOverflow(crop.scale)
  const canPan = ox > 0 || oy > 0

  return createPortal(
    <div
      className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div className="flex flex-col gap-4 w-full max-w-sm">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline font-bold text-on-surface text-base">Crop Photo</h2>
            <p className="text-[10px] text-on-surface-variant font-headline mt-0.5">
              Drag to reframe · fits your {Math.round(aspectRatio * 10) / 10 < 1 ? `${Math.round(1/aspectRatio*10)/10}:1 portrait` : `${Math.round(aspectRatio*10)/10}:1 landscape`} canvas
            </p>
          </div>
          <button onClick={onCancel} className="p-1 text-on-surface-variant hover:text-on-surface">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Crop preview — canvas aspect ratio */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="relative w-full overflow-hidden rounded-xl select-none"
          style={{
            aspectRatio: aspectRatio.toString(),
            cursor: canPan ? 'grab' : 'default',
          }}
        >
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <img
            ref={imgRef}
            src={imageUrl}
            className="absolute w-full h-full pointer-events-none"
            style={{
              objectFit: 'cover',
              objectPosition: `${crop.x * 100}% ${crop.y * 100}%`,
              transform: crop.scale !== 1 ? `scale(${crop.scale})` : undefined,
              transformOrigin: `${crop.x * 100}% ${crop.y * 100}%`,
            }}
            draggable={false}
          />
          {/* Border overlay */}
          <div className="absolute inset-0 border-2 border-white/40 rounded-xl pointer-events-none" />
          {/* Rule-of-thirds grid */}
          <div className="absolute inset-0 pointer-events-none opacity-20">
            <div className="absolute top-1/3 left-0 right-0 h-px bg-white" />
            <div className="absolute top-2/3 left-0 right-0 h-px bg-white" />
            <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white" />
            <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white" />
          </div>
          {canPan && (
            <div className="absolute bottom-2 left-0 right-0 flex justify-center pointer-events-none">
              <span className="text-[9px] font-headline text-white/50 bg-black/30 px-2 py-0.5 rounded-full">
                drag to reframe
              </span>
            </div>
          )}
        </div>

        {/* Zoom */}
        <div className="space-y-1">
          <div className="flex justify-between text-[9px] font-headline text-on-surface-variant uppercase">
            <span>Zoom</span>
            <span>{crop.scale.toFixed(1)}×</span>
          </div>
          <input
            type="range" min={1} max={3} step={0.05}
            value={crop.scale}
            onChange={(e) => handleScaleChange(Number(e.target.value))}
            className="w-full h-1 bg-white/20 accent-primary rounded-full appearance-none cursor-pointer"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-lg border border-white/15 text-on-surface-variant hover:text-on-surface font-headline font-bold text-[11px] uppercase tracking-wider transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(crop)}
            className="flex-2 flex-grow-[2] py-2.5 rounded-lg bg-primary text-on-primary font-headline font-bold text-[11px] uppercase tracking-wider hover:brightness-110 transition-all"
          >
            Apply crop
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

// ─── Compact slider row ──────────────────────────────────────────────────────

function SliderRow({
  label, value, display, min, max, step = 1, onChange,
}: {
  label: string; value: number; display: string
  min: number; max: number; step?: number
  onChange: (v: number) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[9px] font-headline text-on-surface-variant uppercase shrink-0 w-14">{label}</span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 h-0.5 bg-white/15 accent-primary rounded-full appearance-none cursor-pointer"
      />
      <span className="text-[9px] font-headline text-on-surface-variant w-7 text-right shrink-0">{display}</span>
    </div>
  )
}

// ─── BackgroundSection ───────────────────────────────────────────────────────

export function BackgroundSection({
  photoMode = false,
  mapMode = false,
}: {
  photoMode?: boolean
  mapMode?: boolean
}) {
  const [activeTab, setActiveTab] = useState<TabId>(photoMode ? 'image' : 'solid')
  const background = useStore((s) => s.background)
  const setBackground = useStore((s) => s.setBackground)
  const canvasSize = useStore((s) => s.canvasSize)

  const [cropDialog, setCropDialog] = useState<{ url: string; initialCrop: CropState } | null>(null)
  const aspectRatio = canvasSize.width / canvasSize.height

  const openFilePicker = useCallback((onPicked: (url: string) => void) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) onPicked(URL.createObjectURL(file))
    }
    input.click()
  }, [])

  const handleUpload = useCallback(() => {
    openFilePicker((url) => {
      setCropDialog({ url, initialCrop: { x: 0.5, y: 0.5, scale: 1 } })
      setActiveTab('image')
    })
  }, [openFilePicker])

  const handleRecrop = useCallback(() => {
    if (!background.imageUrl) return
    setCropDialog({ url: background.imageUrl, initialCrop: background.imageCrop ?? { x: 0.5, y: 0.5, scale: 1 } })
  }, [background.imageUrl, background.imageCrop])

  function handleCropConfirm(crop: CropState) {
    setBackground({ type: 'image', imageUrl: cropDialog!.url, imageCrop: crop })
    setCropDialog(null)
  }

  const opacity = background.opacity ?? 1
  const adj = background.adjustments
  const vignette = background.vignette ?? 0

  const tabs = (['image', 'solid', 'gradient'] as const)
    .filter((t) => !(photoMode && t === 'solid'))
    .filter((t) => !(mapMode && t === 'image'))

  return (
    <>
      <section className="space-y-1">
        <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
          Background
        </label>

        {/* Tab strip */}
        <div className="flex gap-0.5 bg-surface-container-highest rounded-md p-0.5">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-1 text-[9px] font-headline font-bold uppercase tracking-wider rounded-sm transition-all ${
                activeTab === tab ? 'bg-primary/10 text-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab === 'image' ? 'Photo' : tab === 'solid' ? 'Color' : 'Gradient'}
            </button>
          ))}
        </div>

        {/* ── Image tab ── */}
        {activeTab === 'image' && (
          <div className="space-y-2">
            {!background.imageUrl ? (
              /* Compact upload button */
              <button
                onClick={handleUpload}
                className="w-full flex items-center justify-center gap-2 py-2 border border-dashed border-outline-variant rounded-lg hover:border-primary/50 hover:bg-primary/5 transition-colors"
              >
                <span className="material-symbols-outlined text-primary text-base">add_photo_alternate</span>
                <span className="text-[10px] font-headline font-bold text-on-surface">
                  {photoMode ? 'Upload photo' : 'Upload media'}
                </span>
              </button>
            ) : (
              /* Photo loaded */
              <div className="space-y-2">
                {/* Thumbnail strip + buttons */}
                <div className="flex items-center gap-2">
                  {/* Small thumbnail */}
                  <div
                    className="relative shrink-0 overflow-hidden rounded border border-white/10 cursor-pointer"
                    style={{ width: 48, height: Math.round(48 / aspectRatio) }}
                    onClick={handleRecrop}
                    title="Recrop"
                  >
                    <img
                      src={background.imageUrl}
                      alt=""
                      className="absolute w-full h-full pointer-events-none"
                      style={{
                        objectFit: 'cover',
                        objectPosition: `${(background.imageCrop?.x ?? 0.5) * 100}% ${(background.imageCrop?.y ?? 0.5) * 100}%`,
                        filter: `brightness(${100 + adj.brightness}%) blur(${adj.blur}px)`,
                      }}
                      draggable={false}
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/50 transition-colors group">
                      <span className="material-symbols-outlined text-white opacity-0 group-hover:opacity-100 text-sm">crop</span>
                    </div>
                  </div>
                  {/* Action buttons */}
                  <div className="flex flex-col gap-1 flex-1">
                    <button
                      onClick={handleRecrop}
                      className="flex items-center justify-center gap-1 py-1 rounded bg-primary/10 hover:bg-primary/20 transition-colors text-[9px] font-headline text-primary uppercase tracking-wider"
                    >
                      <span className="material-symbols-outlined text-[10px]">crop</span>Recrop
                    </button>
                    <button
                      onClick={handleUpload}
                      className="flex items-center justify-center gap-1 py-1 rounded border border-white/10 hover:bg-white/5 transition-colors text-[9px] font-headline text-on-surface-variant uppercase tracking-wider"
                    >
                      <span className="material-symbols-outlined text-[10px]">image</span>Change
                    </button>
                  </div>
                </div>

                {/* Compact sliders */}
                <SliderRow label="Bright" value={adj.brightness} display={`${adj.brightness > 0 ? '+' : ''}${adj.brightness}`}
                  min={-50} max={50}
                  onChange={(v) => setBackground({ adjustments: { ...adj, brightness: v } })} />
                <SliderRow label="Blur" value={adj.blur} display={`${adj.blur}`}
                  min={0} max={20}
                  onChange={(v) => setBackground({ adjustments: { ...adj, blur: v } })} />
                <SliderRow label="Vignette" value={vignette} display={`${Math.round(vignette * 100)}%`}
                  min={0} max={1} step={0.05}
                  onChange={(v) => setBackground({ vignette: v })} />
                {!mapMode && (
                  <SliderRow label="Opacity" value={opacity} display={`${Math.round(opacity * 100)}%`}
                    min={0} max={1} step={0.05}
                    onChange={(v) => setBackground({ opacity: v })} />
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Solid tab ── */}
        {activeTab === 'solid' && (
          <div className="space-y-2 max-w-[240px]">
            <HexColorInput value={background.solidColor}
              onChange={(hex) => setBackground({ type: 'solid', solidColor: hex })} />
            {!mapMode && (
              <SliderRow label="Opacity" value={opacity} display={`${Math.round(opacity * 100)}%`}
                min={0} max={1} step={0.05}
                onChange={(v) => setBackground({ opacity: v })} />
            )}
          </div>
        )}

        {/* ── Gradient tab ── */}
        {activeTab === 'gradient' && (
          <div className="space-y-3">
            <div className="space-y-2">
              <HexColorInput
                value={background.gradientColors[0]}
                label="From"
                onChange={(hex) =>
                  setBackground({
                    type: 'gradient',
                    gradientColors: [hex, background.gradientColors[1]],
                  })
                }
              />
              <HexColorInput
                value={background.gradientColors[1]}
                label="To"
                onChange={(hex) =>
                  setBackground({
                    type: 'gradient',
                    gradientColors: [background.gradientColors[0], hex],
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <SliderRow
                label="Angle"
                value={background.gradientAngle}
                display={`${background.gradientAngle}°`}
                min={0}
                max={360}
                step={1}
                onChange={(v) => setBackground({ type: 'gradient', gradientAngle: v })}
              />
              {!mapMode && (
                <SliderRow
                  label="Opacity"
                  value={opacity}
                  display={`${Math.round(opacity * 100)}%`}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(v) => setBackground({ opacity: v })}
                />
              )}
            </div>
          </div>
        )}
      </section>

      {cropDialog && (
        <ImageCropDialog
          imageUrl={cropDialog.url}
          initialCrop={cropDialog.initialCrop}
          aspectRatio={aspectRatio}
          onConfirm={handleCropConfirm}
          onCancel={() => setCropDialog(null)}
        />
      )}
    </>
  )
}
