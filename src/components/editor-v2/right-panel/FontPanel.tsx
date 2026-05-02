import { useStore } from '../../../store'
import { ProGate } from '../../auth/ProGate'

const ROLES: { key: 'hero' | 'secondary' | 'tertiary'; label: string }[] = [
  { key: 'hero', label: 'Hero' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'tertiary', label: 'Tertiary' },
]

/**
 * Font size sliders (per role) + font visibility toggle.
 * Placed above Canvas Format in both single and multi right panels.
 */
export function FontPanel() {
  const fontSizeScale = useStore((s) => s.fontSizeScale)
  const setFontSizeScale = useStore((s) => s.setFontSizeScale)
  const fontVisible = useStore((s) => s.fontVisible)
  const setFontVisible = useStore((s) => s.setFontVisible)

  return (
    <section className="space-y-3 border-t border-white/5 pt-4">
      {/* Header row: "Font" title + visibility toggle */}
      <div className="flex items-center justify-between">
        <label className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
          Font
        </label>
        <button
          onClick={() => setFontVisible(!fontVisible)}
          title={fontVisible ? 'Hide all fonts' : 'Show all fonts'}
          className={`flex items-center gap-1 text-[10px] font-headline px-2 py-0.5 rounded-md border transition-all ${
            fontVisible
              ? 'bg-primary/10 border-primary/30 text-primary'
              : 'bg-surface-container-highest border-white/10 text-on-surface-variant hover:border-white/20'
          }`}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 13 }}>
            {fontVisible ? 'visibility' : 'visibility_off'}
          </span>
          <span>{fontVisible ? 'Visible' : 'Hidden'}</span>
        </button>
      </div>

      {/* Per-role sliders */}
      {fontVisible && (
        <ProGate feature="canCustomizeFontSize">
          <div className="space-y-2">
            {ROLES.map(({ key, label }) => {
              const scale = fontSizeScale[key]
              return (
                <div
                  key={key}
                  className="grid grid-cols-[70px_minmax(0,1fr)_28px] items-center gap-2 text-[10px] font-headline text-on-surface-variant"
                >
                  <span>{label}</span>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.05}
                    value={scale}
                    onChange={(e) => setFontSizeScale(key, Number(e.target.value))}
                    className="w-full h-1 bg-surface-container-highest accent-primary rounded-full appearance-none cursor-pointer"
                  />
                  <span className="text-right text-on-surface font-bold tabular-nums">
                    {scale.toFixed(1)}×
                  </span>
                </div>
              )
            })}
            <button
              onClick={() => {
                setFontSizeScale('hero', 1)
                setFontSizeScale('secondary', 1)
                setFontSizeScale('tertiary', 1)
              }}
              className="text-[9px] font-headline text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Reset sizes
            </button>
          </div>
        </ProGate>
      )}
    </section>
  )
}
