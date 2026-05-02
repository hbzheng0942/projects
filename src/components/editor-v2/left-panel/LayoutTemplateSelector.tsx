import { useStore } from '../../../store'
import { MULTI_TEMPLATES } from '../../../templates/multiTemplates'
import type { MultiLayoutTemplate } from '../../../types/activitySet'

const ORDER: MultiLayoutTemplate[] = [
  'unified_canvas',
  'map_dominant',
  'split_magazine',
  'stats_hero',
  'grid_atlas',
  'timeline_ribbon',
]

export function LayoutTemplateSelector() {
  const layoutTemplate = useStore((s) => s.layoutTemplate)
  const setLayoutTemplate = useStore((s) => s.setLayoutTemplate)
  const canvasPreset = useStore((s) => s.canvasSize.preset)

  return (
    <section className="space-y-1">
      <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
        Layout Template
      </label>
      <div className="space-y-1 max-h-[140px] overflow-y-auto pr-0.5">
        {ORDER.map((id) => {
          const tmpl = MULTI_TEMPLATES[id]
          const disabled = tmpl.disabledPresets?.includes(canvasPreset) ?? false
          const isSelected = layoutTemplate === id
          return (
            <button
              key={id}
              disabled={disabled}
              onClick={() => setLayoutTemplate(id)}
              title={
                disabled
                  ? `Not available on ${canvasPreset} canvas`
                  : tmpl.description
              }
              className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-left transition-all ${
                disabled
                  ? 'opacity-40 cursor-not-allowed'
                  : isSelected
                    ? 'bg-primary/10 border-l-[3px] border-primary'
                    : 'border-l-[3px] border-transparent hover:bg-white/5'
              }`}
            >
              <div className="flex-1 min-w-0">
                <p
                  className={`font-headline text-[11px] font-bold truncate ${
                    isSelected && !disabled ? 'text-primary' : 'text-on-surface'
                  }`}
                >
                  {tmpl.name}
                </p>
                <p className="text-[9px] text-on-surface-variant/70 font-headline truncate">
                  {tmpl.description}
                </p>
              </div>
              {isSelected && !disabled && (
                <span className="material-symbols-outlined text-primary text-sm shrink-0">
                  check_circle
                </span>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
