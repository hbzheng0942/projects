import { useStore } from '../../../store'
import { MULTI_TEMPLATES } from '../../../templates/multiTemplates'
import {
  ALL_MULTI_WIDGET_TYPES,
  MULTI_WIDGET_LABELS,
  getMultiWidgetValue,
  type MultiWidgetType,
} from '../../../lib/multiWidgetValue'
import { CanvasSizeSection } from '../left-panel/CanvasSizeSection'
import { FontPanel } from './FontPanel'

const ROLE_COLORS: Record<string, string> = {
  hero: 'text-primary bg-primary/10',
  secondary: 'text-[#00FF88] bg-[#00FF88]/10',
  tertiary: 'text-on-surface-variant bg-white/5',
}

export function MultiRightPanel() {
  const layoutTemplate = useStore((s) => s.layoutTemplate)
  const canvasPreset = useStore((s) => s.canvasSize.preset)
  const assignments = useStore((s) => s.multiSlotAssignments)
  const setAssignment = useStore((s) => s.setMultiSlotAssignment)
  const activitySet = useStore((s) => s.activitySet)

  const tmpl = MULTI_TEMPLATES[layoutTemplate]
  const metricSlots = tmpl.layouts[canvasPreset].slots.filter((s) => s.role !== 'map')

  return (
    <aside className="h-full w-[300px] border-l border-white/5 bg-surface-container-low/80 backdrop-blur-xl flex flex-col py-6 px-4 gap-y-6 overflow-y-auto">
      <header>
        <h2 className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
          Data Slots
        </h2>
        <p className="text-[10px] text-on-surface-variant font-headline">
          Assign aggregates to layout slots
        </p>
      </header>

      {activitySet && (
        <section className="grid grid-cols-2 gap-2 px-2 py-2 rounded-md bg-surface-container-highest/40 border border-white/5">
          <Stat label="Total" value={`${activitySet.aggregates.totalDistance.toFixed(1)} km`} />
          <Stat label="Count" value={String(activitySet.aggregates.activityCount)} />
          <Stat
            label="Elev"
            value={`${Math.round(activitySet.aggregates.totalElevGain)} m`}
          />
          <Stat
            label="Period"
            value={activitySet.aggregates.dateRange[0].slice(0, 7)}
          />
        </section>
      )}

      <div className="space-y-4">
        <section className="space-y-2">
          {metricSlots.map((slot) => {
            const assignment = assignments[slot.id] ?? null
            const preview =
              assignment && activitySet
                ? getMultiWidgetValue(assignment, activitySet.aggregates)
                : null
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
                  <span className="text-[9px] text-on-surface-variant/50 font-headline">
                    {slot.id}
                  </span>
                </div>
                <select
                  value={assignment ?? ''}
                  onChange={(e) =>
                    setAssignment(slot.id, (e.target.value as MultiWidgetType) || null)
                  }
                  className="w-full bg-surface-container-highest text-on-surface text-[11px] font-headline rounded-md px-2.5 py-1.5 border border-white/8 focus:outline-none focus:border-primary/50 cursor-pointer"
                >
                  <option value="">— Empty —</option>
                  {ALL_MULTI_WIDGET_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {MULTI_WIDGET_LABELS[type]}
                    </option>
                  ))}
                </select>
                {preview && (
                  <p className="text-[10px] font-headline text-on-surface-variant truncate">
                    {preview.value} {preview.unit}
                  </p>
                )}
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[9px] font-headline text-on-surface-variant uppercase tracking-widest">
        {label}
      </span>
      <span className="text-[12px] font-headline font-bold text-on-surface">{value}</span>
    </div>
  )
}
