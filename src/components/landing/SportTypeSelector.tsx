import { useStore } from '../../store'
import type { SportType } from '../../types/canvas'

const SPORT_OPTIONS: { type: SportType; label: string; icon: string }[] = [
  { type: 'cycling', label: 'Cycling', icon: 'directions_bike' },
  { type: 'running', label: 'Running', icon: 'directions_run' },
  { type: 'hiking', label: 'Hiking', icon: 'hiking' },
  { type: 'other', label: 'Others', icon: 'category' },
]

export function SportTypeSelector() {
  const sportType = useStore((s) => s.sportType)
  const setSportType = useStore((s) => s.setSportType)

  return (
    <div className="w-full flex gap-3">
      {SPORT_OPTIONS.map(({ type, label, icon }) => {
        const isSelected = sportType === type
        return (
          <button
            key={type}
            onClick={() => setSportType(type)}
            className={`flex-1 flex flex-col items-center gap-2 py-3 rounded-xl border transition-all ${
              isSelected
                ? 'bg-primary/10 border-primary text-primary ring-1 ring-primary'
                : 'border-white/10 text-on-surface-variant hover:border-white/20 hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-2xl">{icon}</span>
            <span className="font-headline text-[11px] font-bold uppercase tracking-wider">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
