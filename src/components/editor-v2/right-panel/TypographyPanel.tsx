import { useRef, useState } from 'react'
import { useStore } from '../../../store'
import { TRAIL_COLORS } from '../../../lib/constants'
import { ColorPickerPopover } from '../left-panel/ColorPickerPopover'

const ROLES: { key: 'hero' | 'secondary' | 'tertiary'; label: string }[] = [
  { key: 'hero', label: 'Hero' },
  { key: 'secondary', label: 'Sec' },
  { key: 'tertiary', label: 'Ter' },
]

export function TypographyPanel() {
  const fontVisible = useStore((s) => s.fontVisible)
  const setFontVisible = useStore((s) => s.setFontVisible)
  const fontSizeScale = useStore((s) => s.fontSizeScale)
  const setFontSizeScale = useStore((s) => s.setFontSizeScale)
  const showActivityMeta = useStore((s) => s.showActivityMeta)
  const setShowActivityMeta = useStore((s) => s.setShowActivityMeta)
  const trailColor = useStore((s) => s.trailStyle.color)
  const trailColorMode = useStore((s) => s.trailColorMode)
  const uploadMode = useStore((s) => s.uploadMode)
  const fontColor = useStore((s) => s.fontColor)
  const setFontColor = useStore((s) => s.setFontColor)
  const [pickerOpen, setPickerOpen] = useState(false)
  const addBtnRef = useRef<HTMLButtonElement>(null)

  const effectiveColor = fontColor ?? trailColor
  const followPathDisabled =
    uploadMode === 'multi' && trailColorMode !== 'uniform' && trailColorMode !== 'heatmap'

  return (
    <section className="space-y-2 border-t border-white/5 pt-3">
      <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-primary">
        Typography
      </label>

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-headline text-on-surface">Font Color</span>
          <button
            onClick={() => {
              if (followPathDisabled) return
              setFontColor(null)
            }}
            disabled={followPathDisabled}
            className={`text-[9px] font-headline font-bold uppercase tracking-wider px-1.5 py-0.5 rounded transition-all ${
              followPathDisabled
                ? 'text-on-surface-variant/40 border border-white/8 cursor-not-allowed'
                : fontColor === null
                ? 'bg-primary/15 text-primary border border-primary/30'
                : 'text-on-surface-variant hover:text-on-surface border border-transparent hover:border-white/10'
            }`}
            title="Follow trail path color"
          >
            Follow Path
          </button>
        </div>

        <div className="relative">
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
          {TRAIL_COLORS.map((color) => (
            <button
              key={color}
              onClick={() => setFontColor(color)}
              className={`w-[15px] h-[15px] rounded-full transition-all ${
                effectiveColor === color ? 'ring-2 ring-white ring-offset-1 ring-offset-surface' : ''
              }`}
              style={{
                backgroundColor: color,
                border: color === '#000000' ? '1px solid rgba(255,255,255,0.25)' : undefined,
              }}
            />
          ))}
          <button
            ref={addBtnRef}
            onClick={() => setPickerOpen((v) => !v)}
            className="w-[15px] h-[15px] rounded-full bg-surface-container-highest border border-white/20 flex items-center justify-center hover:border-white/40 transition-colors"
            title="Custom font color"
          >
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 10 }}>
              add
            </span>
          </button>
        </div>
          {pickerOpen && (
            <ColorPickerPopover
              color={effectiveColor}
              onChange={(c) => setFontColor(c)}
              onClose={() => setPickerOpen(false)}
              anchorRef={addBtnRef}
            />
          )}
        </div>
      </div>

      <div className="space-y-1 pt-1 border-t border-white/5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-headline text-on-surface">Font Size</span>
          <button
            onClick={() => setFontVisible(!fontVisible)}
            className={`flex items-center gap-1 text-[9px] font-headline font-bold px-1.5 py-0.5 rounded border transition-all ${
              fontVisible
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'bg-surface-container-highest border-white/10 text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 12 }}>
              {fontVisible ? 'visibility' : 'visibility_off'}
            </span>
            {fontVisible ? 'Visible' : 'Hidden'}
          </button>
        </div>

        {fontVisible && (
          <div className="space-y-1">
          {ROLES.map((role) => {
            const scale = fontSizeScale[role.key]
            return (
              <div
                key={role.key}
                className="grid grid-cols-[30px_minmax(0,1fr)_28px] items-center gap-2 text-[9px] font-headline text-on-surface-variant"
              >
                <span>{role.label}</span>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.05}
                  value={scale}
                  onChange={(e) => setFontSizeScale(role.key, Number(e.target.value))}
                  className="w-full h-1 bg-surface-container-highest accent-primary rounded-full appearance-none cursor-pointer"
                />
                <span className="text-right text-on-surface font-bold">{scale.toFixed(1)}x</span>
              </div>
            )
          })}
          </div>
        )}
        </div>

        {uploadMode === 'multi' && (
          <div className="flex items-center justify-between gap-2 pt-0.0">
            <span className="text-[11px] font-headline text-on-surface">Sub Title</span>
            <button
              onClick={() => setShowActivityMeta(!showActivityMeta)}
              className={`flex items-center gap-1 text-[9px] font-headline font-bold px-1.5 py-0.5 rounded border transition-all ${
                showActivityMeta
                  ? 'bg-primary/10 border-primary/30 text-primary'
                  : 'bg-surface-container-highest border-white/10 text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 12 }}>
                {showActivityMeta ? 'visibility' : 'visibility_off'}
              </span>
              {showActivityMeta ? 'Visible' : 'Hidden'}
            </button>
          </div>
        )}
    </section>
  )
}
