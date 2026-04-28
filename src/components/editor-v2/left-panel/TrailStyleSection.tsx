import { useState, useRef } from 'react'
import { useStore } from '../../../store'
import { TRAIL_COLORS } from '../../../lib/constants'
import { ColorPickerPopover } from './ColorPickerPopover'

const GRADIENT_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'speed', label: 'Speed' },
  { value: 'elevation', label: 'Elev' },
  { value: 'heartRate', label: 'HR' },
] as const

interface ColorSwatchRowProps {
  colors: string[]
  selected: string
  customColor: string | null
  onSelect: (c: string) => void
  onCustom: (c: string) => void
}

function ColorSwatchRow({ colors, selected, customColor, onSelect, onCustom }: ColorSwatchRowProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const addBtnRef = useRef<HTMLButtonElement>(null)

  // Whether the current selection is a custom (non-preset) color
  const isCustomActive = customColor !== null && !colors.includes(selected)

  return (
    <div className="relative">
      <div className="flex items-center flex-wrap gap-1.5">
        {colors.map((color) => (
          <button
            key={color}
            onClick={() => onSelect(color)}
            className={`w-[18px] h-[18px] rounded-full transition-all shrink-0 ${
              selected === color ? 'ring-2 ring-white ring-offset-1 ring-offset-surface scale-110' : 'hover:scale-105'
            }`}
            style={{
              backgroundColor: color,
              border: color === '#000000' ? '1px solid rgba(255,255,255,0.2)' : undefined,
            }}
          />
        ))}

        {/* Custom color dot — shows when a non-preset color is active */}
        {isCustomActive && (
          <button
            onClick={() => setPickerOpen((v) => !v)}
            className="w-[18px] h-[18px] rounded-full ring-2 ring-white ring-offset-1 ring-offset-surface scale-110 shrink-0"
            style={{ backgroundColor: selected }}
          />
        )}

        {/* "+" button */}
        <button
          ref={addBtnRef}
          onClick={() => setPickerOpen((v) => !v)}
          className="w-[18px] h-[18px] rounded-full bg-surface-container-highest border border-white/20 flex items-center justify-center hover:border-white/40 transition-colors shrink-0"
          title="Custom color"
        >
          <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 11 }}>add</span>
        </button>
      </div>

      {pickerOpen && (
        <ColorPickerPopover
          color={selected}
          onChange={(c) => { onCustom(c); onSelect(c) }}
          onClose={() => setPickerOpen(false)}
          anchorRef={addBtnRef}
        />
      )}
    </div>
  )
}

interface TrailStyleSectionProps {
  hidePathElements?: boolean
}

export function TrailStyleSection({ hidePathElements = false }: TrailStyleSectionProps = {}) {
  const trailStyle = useStore((s) => s.trailStyle)
  const fontColor = useStore((s) => s.fontColor)
  const kmMarkers = useStore((s) => s.kmMarkers)
  const gradientEncoding = useStore((s) => s.gradientEncoding)
  const setTrailColor = useStore((s) => s.setTrailColor)
  const setFontColor = useStore((s) => s.setFontColor)
  const setTrailThickness = useStore((s) => s.setTrailThickness)
  const setGlowIntensity = useStore((s) => s.setGlowIntensity)
  const setKmMarkers = useStore((s) => s.setKmMarkers)
  const setGradientEncoding = useStore((s) => s.setGradientEncoding)

  // Resolved font color for display (null = follows trail color)
  const effectiveFontColor = fontColor ?? trailStyle.color
  const [customFontColor, setCustomFontColor] = useState<string | null>(null)

  return (
    <section className="space-y-4">
      <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
        Trail Path
      </label>

      <div className="space-y-3">
        {/* Path Color */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-headline text-on-surface">Path Color</span>
          <ColorSwatchRow
            colors={TRAIL_COLORS}
            selected={trailStyle.color}
            customColor={TRAIL_COLORS.includes(trailStyle.color) ? null : trailStyle.color}
            onSelect={setTrailColor}
            onCustom={() => {}}
          />
        </div>

        {/* Thickness */}
        <div className="space-y-1">
          <div className="grid grid-cols-[100px_minmax(0,1fr)] items-center gap-3 text-[10px] font-headline text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span>Thickness</span>
              <span className="font-bold text-on-surface">{trailStyle.thickness}px</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={trailStyle.thickness}
              onChange={(e) => setTrailThickness(Number(e.target.value))}
              className="w-full h-1 bg-surface-container-highest accent-primary rounded-full appearance-none cursor-pointer"
            />
          </div>
        </div>

        {/* Glow */}
        <div className="space-y-1">
          <div className="grid grid-cols-[100px_minmax(0,1fr)] items-center gap-3 text-[10px] font-headline text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span>Glow Bloom</span>
              <span className="font-bold text-on-surface">{Math.round(trailStyle.glowIntensity * 20)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={0.5}
              value={trailStyle.glowIntensity}
              onChange={(e) => setGlowIntensity(Number(e.target.value))}
              className="w-full h-1 bg-surface-container-highest accent-primary rounded-full appearance-none cursor-pointer"
            />
          </div>
        </div>

        {/* Path Elements — hidden for multi-activity (not applicable to aggregates) */}
        {!hidePathElements && (
          <div className="space-y-2 pt-1 border-t border-white/5">
            <span className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">
              Path Elements
            </span>

            {/* KM Markers */}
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

            {/* Gradient Encoding */}
            <div className="space-y-1.5">
              <p className="font-headline text-[11px] text-on-surface">Gradient Encoding</p>
              <div className="grid grid-cols-4 gap-1">
                {GRADIENT_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setGradientEncoding(value)}
                    className={`py-1 rounded text-[9px] font-headline font-bold uppercase tracking-wider transition-all ${
                      gradientEncoding === value
                        ? 'bg-primary/15 text-primary border border-primary/40'
                        : 'bg-surface-container-highest text-on-surface-variant border border-transparent hover:border-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Font Color */}
        <div className="space-y-1.5 pt-1 border-t border-white/5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-headline text-on-surface">Font Color</span>
            <button
              onClick={() => setFontColor(null)}
              className={`text-[9px] font-headline uppercase tracking-wider px-1.5 py-0.5 rounded transition-all ${
                fontColor === null
                  ? 'bg-primary/15 text-primary border border-primary/30'
                  : 'text-on-surface-variant hover:text-on-surface border border-transparent hover:border-white/10'
              }`}
            >
              Follow Path
            </button>
          </div>
          <ColorSwatchRow
            colors={TRAIL_COLORS}
            selected={effectiveFontColor}
            customColor={customFontColor}
            onSelect={(c) => setFontColor(c)}
            onCustom={(c) => setCustomFontColor(c)}
          />
        </div>
      </div>
    </section>
  )
}
