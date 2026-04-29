import { useStore } from '../../store'
import type { UploadMode } from '../../types/activitySet'

const MODES: { id: UploadMode; label: string; sub: string; icon: string }[] = [
  {
    id: 'single',
    label: 'Single Activity',
    sub: 'One trail, one art',
    icon: 'route',
  },
  {
    id: 'multi',
    label: 'Multi-Activity Recap',
    sub: 'Travel without Limit',
    icon: 'grid_view',
  },
]

export function ModeToggle() {
  const uploadMode = useStore((s) => s.uploadMode)
  const setUploadMode = useStore((s) => s.setUploadMode)

  return (
    <div className="w-full max-w-[480px] mx-auto mb-4">
      <div className="flex gap-2 p-1 rounded-full bg-surface-container-low border border-outline-variant/40">
        {MODES.map((m) => {
          const active = uploadMode === m.id
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setUploadMode(m.id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-full transition-all font-headline text-sm ${
                active
                  ? 'bg-primary text-on-primary shadow'
                  : 'text-on-surface-variant hover:bg-surface-container'
              }`}
              aria-pressed={active}
            >
              <span className="material-symbols-outlined text-[18px]">{m.icon}</span>
              <span className="font-medium">{m.label}</span>
            </button>
          )
        })}
      </div>
      <p className="text-center text-[11px] text-on-surface-variant/70 mt-2 font-headline tracking-wider uppercase">
        {MODES.find((m) => m.id === uploadMode)?.sub}
      </p>
    </div>
  )
}
