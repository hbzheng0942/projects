import { useRef, useState } from 'react'
import { useStore } from '../../../store'
import { TRAIL_COLORS } from '../../../lib/constants'
import { ColorPickerPopover } from '../left-panel/ColorPickerPopover'
import type { TrailColorMode } from '../../../types/activitySet'

const GRADIENT_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'speed', label: 'Speed' },
  { value: 'elevation', label: 'Elev' },
  { value: 'heartRate', label: 'HR' },
] as const

interface TrailStylePanelProps {
  hidePathElements?: boolean
  includeColorMode?: boolean
}

const MULTI_MODES: { id: TrailColorMode; label: string; desc: string }[] = [
  { id: 'uniform', label: 'Uniform', desc: 'Single color' },
  { id: 'chronological', label: 'Chrono', desc: 'Cool → warm over time' },
  { id: 'heatmap', label: 'Heatmap', desc: 'Overlap glow' },
  { id: 'neon', label: 'Neon', desc: 'Cycling neon palette' },
  { id: 'aurora', label: 'Aurora', desc: 'Blue → green → purple' },
  { id: 'sunset', label: 'Sunset', desc: 'Red → orange → yellow' },
]

export function TrailStylePanel({
  hidePathElements = false,
  includeColorMode = false,
}: TrailStylePanelProps = {}) {
  const trailStyle = useStore((s) => s.trailStyle)
  const kmMarkers = useStore((s) => s.kmMarkers)
  const gradientEncoding = useStore((s) => s.gradientEncoding)
  const trailColorMode = useStore((s) => s.trailColorMode)
  const setTrailColor = useStore((s) => s.setTrailColor)
  const setTrailThickness = useStore((s) => s.setTrailThickness)
  const setGlowIntensity = useStore((s) => s.setGlowIntensity)
  const setKmMarkers = useStore((s) => s.setKmMarkers)
  const setGradientEncoding = useStore((s) => s.setGradientEncoding)
  const setTrailColorMode = useStore((s) => s.setTrailColorMode)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [customColor, setCustomColor] = useState<string | null>(null)
  const addBtnRef = useRef<HTMLButtonElement>(null)

  const showColorRow = !includeColorMode || trailColorMode === 'uniform' || trailColorMode === 'heatmap'

  return (
    <section className="space-y-2 border-t border-white/5 pt-3">
      <div className="flex items-center justify-between gap-2">
        <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-primary">
          {includeColorMode ? 'Trail' : 'Trail Path'}
        </label>
      </div>

      {includeColorMode && (
        <div className="space-y-2">
          <p className="text-[10px] font-headline text-on-surface-variant uppercase tracking-wider">Color mode</p>
          <div className="grid grid-cols-2 gap-1">
            {MULTI_MODES.map((mode) => {
              const selected = trailColorMode === mode.id
              return (
                <button
                  key={mode.id}
                  onClick={() => setTrailColorMode(mode.id)}
                  className={`text-left px-2 py-1.5 rounded-md border transition-colors ${
                    selected
                      ? 'bg-primary/15 border-primary/60 text-primary'
                      : 'bg-surface-container-highest/40 border-white/10 text-on-surface hover:border-white/20'
                  }`}
                >
                  <p className="text-[10px] font-headline font-bold leading-tight">{mode.label}</p>
                  <p className="text-[9px] font-headline opacity-60 leading-tight truncate">{mode.desc}</p>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {showColorRow && (
        <div className="relative">
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
          {TRAIL_COLORS.map((color) => (
            <button
              key={color}
              onClick={() => setTrailColor(color)}
              className={`w-[16px] h-[16px] rounded-full transition-all ${
                trailStyle.color === color ? 'ring-2 ring-white ring-offset-1 ring-offset-surface' : ''
              }`}
              style={{
                backgroundColor: color,
                border: color === '#000000' ? '1px solid rgba(255,255,255,0.25)' : undefined,
              }}
            />
          ))}
          {customColor && (
            <button
              onClick={() => {
                setTrailColor(customColor)
                setPickerOpen(true)
              }}
              className="w-[16px] h-[16px] rounded-full ring-2 ring-white ring-offset-1 ring-offset-surface"
              style={{ backgroundColor: customColor }}
            />
          )}
          <button
            ref={addBtnRef}
            onClick={() => setPickerOpen((v) => !v)}
            className="w-[16px] h-[16px] rounded-full bg-surface-container-highest border border-white/20 flex items-center justify-center hover:border-white/40 transition-colors"
            title="Custom trail color"
          >
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 11 }}>
              add
            </span>
          </button>
        </div>
        {pickerOpen && (
          <ColorPickerPopover
            color={trailStyle.color}
            onChange={(c) => {
              setCustomColor(c)
              setTrailColor(c)
            }}
            onClose={() => setPickerOpen(false)}
            anchorRef={addBtnRef}
          />
        )}
      </div>
      )}

      <SliderRow
        label="Thickness"
        value={trailStyle.thickness}
        min={1}
        max={10}
        step={0.5}
        display={`${trailStyle.thickness}px`}
        onChange={setTrailThickness}
      />

      <SliderRow
        label="Glow"
        value={trailStyle.glowIntensity}
        min={0}
        max={5}
        step={0.5}
        display={`${Math.round(trailStyle.glowIntensity * 20)}%`}
        onChange={setGlowIntensity}
      />

      {!hidePathElements && (
        <>
          <div className="pt-1 border-t border-white/5 space-y-1">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-headline text-[11px] text-on-surface">Markers</p>
                <p className="text-[9px] text-on-surface-variant font-headline">Milestones along path</p>
              </div>
              <button
                onClick={() => setKmMarkers(!kmMarkers)}
                className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${
                  kmMarkers ? 'bg-primary' : 'bg-surface-container-highest'
                }`}
              >
                <div
                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    kmMarkers ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="font-headline text-[11px] text-on-surface">Gradient Encoding</p>
              <div className="grid grid-cols-4 gap-1">
                {GRADIENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setGradientEncoding(opt.value)}
                    className={`py-1 rounded text-[9px] font-headline font-bold uppercase tracking-wider transition-all ${
                      gradientEncoding === opt.value
                        ? 'bg-primary/15 text-primary border border-primary/40'
                        : 'bg-surface-container-highest text-on-surface-variant border border-transparent hover:border-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (v: number) => void
}) {
  return (
    <div className="grid grid-cols-[62px_minmax(0,1fr)_34px] items-center gap-2 text-[9px] font-headline text-on-surface-variant">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1 bg-surface-container-highest accent-primary rounded-full appearance-none cursor-pointer"
      />
      <span className="text-right text-on-surface font-bold">{display}</span>
    </div>
  )
}
