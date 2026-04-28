import { useStore } from '../../../store'
import { TEMPLATES, WIDGET_LABELS } from '../../../templates/templates'
import { ALL_WIDGET_TYPES } from '../../../lib/widgetValue'
import { ActivitySummary } from '../../editor-v2/right-panel/ActivitySummary'
import { CanvasSizeSection } from '../left-panel/CanvasSizeSection'
import { FontPanel } from './FontPanel'
import type { WidgetType } from '../../../types/canvas'

const ROLE_COLORS: Record<string, string> = {
  hero: 'text-primary bg-primary/10',
  secondary: 'text-[#00FF88] bg-[#00FF88]/10',
  tertiary: 'text-on-surface-variant bg-white/5',
}

export function RightPanelV2() {
  const templateId = useStore((s) => s.templateId)
  const canvasSize = useStore((s) => s.canvasSize)
  const slotAssignments = useStore((s) => s.slotAssignments)
  const setSlotAssignment = useStore((s) => s.setSlotAssignment)
  
  const template = TEMPLATES[templateId]
  const metricSlots = template.layouts[canvasSize.preset].slots.filter(
    (s) => s.role !== 'map',
  )

  return (
    <aside className="h-full w-[300px] border-l border-white/5 bg-surface-container-low/80 backdrop-blur-xl flex flex-col py-6 px-4 gap-y-6 overflow-y-auto">
      <header>
        <h2 className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
          Data Slots
        </h2>
        <p className="text-[10px] text-on-surface-variant font-headline">Assign metrics to layout slots</p>
      </header>

      <ActivitySummary />

      <div className="space-y-4">
        {/* Slot Assignments */}
        <section className="space-y-2">
          {metricSlots.map((slot) => {
            const assignment = slotAssignments[slot.id] ?? null
            return (
              <div key={slot.id} className="bg-surface-container-high rounded-lg p-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[9px] font-headline font-bold uppercase tracking-widest px-1.5 py-0.5 rounded ${
                      ROLE_COLORS[slot.role] ?? ROLE_COLORS.tertiary
                    }`}
                  >
                    {slot.role}
                  </span>
                  <span className="text-[9px] text-on-surface-variant/50 font-headline">{slot.id}</span>
                </div>
                <select
                  value={assignment ?? ''}
                  onChange={(e) =>
                    setSlotAssignment(slot.id, (e.target.value as WidgetType) || null)
                  }
                  className="w-full bg-surface-container-highest text-on-surface text-[11px] font-headline rounded-md px-2.5 py-1.5 border border-white/8 focus:outline-none focus:border-primary/50 cursor-pointer"
                >
                  <option value="">— Empty —</option>
                  {ALL_WIDGET_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {WIDGET_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
        </section>

        <FontPanel />
        <CanvasSizeSection />
      </div>
    </aside>
  )
}
