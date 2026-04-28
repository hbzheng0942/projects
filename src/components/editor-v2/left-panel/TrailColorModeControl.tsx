import { useStore } from '../../../store'
import type { TrailColorMode } from '../../../types/activitySet'

const MODES: { id: TrailColorMode; label: string; desc: string }[] = [
  { id: 'uniform', label: 'Uniform', desc: 'Single color' },
  { id: 'chronological', label: 'Chrono', desc: 'Cool → warm over time' },
  { id: 'heatmap', label: 'Heatmap', desc: 'Overlap glow' },
  { id: 'neon', label: 'Neon', desc: 'Cycling neon palette' },
  { id: 'aurora', label: 'Aurora', desc: 'Blue → green → purple' },
  { id: 'sunset', label: 'Sunset', desc: 'Red → orange → yellow' },
]

export function TrailColorModeControl() {
  const colorMode = useStore((s) => s.trailColorMode)
  const setColorMode = useStore((s) => s.setTrailColorMode)

  return (
    <section className="space-y-2">
      <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
        Trail Color Mode
      </label>
      <div className="max-h-[80px] overflow-y-auto pr-0.5">
        <div className="grid grid-cols-2 gap-1">
          {MODES.map((m) => {
            const selected = colorMode === m.id
            return (
              <button
                key={m.id}
                onClick={() => setColorMode(m.id)}
                title={m.desc}
                className={`text-left px-2 py-1.5 rounded-md border transition-colors ${
                  selected
                    ? 'bg-primary/15 border-primary/60 text-primary'
                    : 'bg-surface-container-highest/40 border-white/10 text-on-surface hover:border-white/20'
                }`}
              >
                <p className="text-[10px] font-headline font-bold leading-tight">{m.label}</p>
                <p className="text-[9px] font-headline opacity-60 leading-tight truncate">{m.desc}</p>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
