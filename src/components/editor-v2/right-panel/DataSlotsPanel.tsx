import { useMemo } from 'react'
import { useStore } from '../../../store'
import { TEMPLATES, WIDGET_LABELS } from '../../../templates/templates'
import { ALL_WIDGET_TYPES } from '../../../lib/widgetValue'
import { MULTI_TEMPLATES } from '../../../templates/multiTemplates'
import {
  ALL_MULTI_WIDGET_TYPES,
  MULTI_WIDGET_LABELS,
  type MultiWidgetType,
} from '../../../lib/multiWidgetValue'
import type { WidgetType } from '../../../types/canvas'
import type { MultiLayoutTemplate } from '../../../types/activitySet'

const DYNAMIC_VISIBLE_SLOT_IDS: Partial<Record<MultiLayoutTemplate, string[]>> = {
  atlas_wall: ['hero', 'sec-1', 'sec-2'],
  cinematic_band: ['hero', 'sec-1', 'sec-2', 'tert-1', 'tert-2', 'tert-3'],
  contour_columns: ['hero', 'sec-1', 'sec-2', 'tert-1', 'tert-2', 'tert-3'],
  signal_cards: ['hero', 'sec-1', 'sec-2', 'sec-3'],
  elevation_story: ['hero', 'sec-1', 'sec-2'],
  route_radar: ['hero', 'sec-1', 'sec-2', 'sec-3', 'tert-1'],
  twin_panorama: ['hero', 'sec-1', 'sec-2'],
  chrono_columns: ['hero', 'sec-1', 'sec-2'],
  summit_board: ['hero', 'sec-1', 'sec-2'],
  ledger_focus: ['hero', 'sec-1', 'sec-2', 'sec-3'],
}

interface DataSlotsPanelProps {
  multi?: boolean
}

export function DataSlotsPanel({ multi = false }: DataSlotsPanelProps = {}) {
  const canvasPreset = useStore((s) => s.canvasSize.preset)

  const templateId = useStore((s) => s.templateId)
  const slotAssignments = useStore((s) => s.slotAssignments)
  const setSlotAssignment = useStore((s) => s.setSlotAssignment)

  const multiTemplate = useStore((s) => s.layoutTemplate)
  const multiAssignments = useStore((s) => s.multiSlotAssignments)
  const setMultiAssignment = useStore((s) => s.setMultiSlotAssignment)

  const slots = useMemo(() => {
    if (multi) {
      const allSlots = MULTI_TEMPLATES[multiTemplate].layouts[canvasPreset].slots.filter((s) => s.role !== 'map')
      const visibleIds = DYNAMIC_VISIBLE_SLOT_IDS[multiTemplate]
      if (!visibleIds) return allSlots
      return allSlots.filter((s) => visibleIds.includes(s.id))
    }
    return TEMPLATES[templateId].layouts[canvasPreset].slots.filter((s) => s.role !== 'map')
  }, [canvasPreset, multi, multiTemplate, templateId])

  return (
    <section className="space-y-2 border-t border-white/5 pt-1">
      <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-primary">
        Data Slots
      </label>

      <div className="space-y-1.5">
        {slots.map((slot) => (
          <div key={slot.id} className="bg-surface-container-high rounded-lg px-2 py-1 border border-white/10">
            <div className="flex items-center gap-2">
              <span className={`w-[70px] h-7 flex items-center px-1 text-[9px] leading-none font-headline font-bold uppercase tracking-widest rounded ${slotRoleClass(slot.role)}`}>
                {slotRoleText(slot.role)}
              </span>
              {multi ? (
                <div className="relative flex-1 min-w-0">
                  <select
                    value={multiAssignments[slot.id] ?? ''}
                    onChange={(e) =>
                      setMultiAssignment(slot.id, (e.target.value as MultiWidgetType) || null)
                    }
                    className="appearance-none w-full bg-surface-container-highest text-on-surface text-[9px] leading-none font-headline rounded-md px-2 pr-6 border border-white/10 focus:outline-none focus:border-primary/50 cursor-pointer h-7"
                  >
                    <option value="">Empty</option>
                    {ALL_MULTI_WIDGET_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {MULTI_WIDGET_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="relative flex-1 min-w-0">
                  <select
                    value={slotAssignments[slot.id] ?? ''}
                    onChange={(e) =>
                      setSlotAssignment(slot.id, (e.target.value as WidgetType) || null)
                    }
                    className="appearance-none w-full bg-surface-container-highest text-on-surface text-[11px] leading-none font-headline rounded-md px-2 pr-6 border border-white/10 focus:outline-none focus:border-primary/50 cursor-pointer h-8"
                  >
                    <option value="">Empty</option>
                    {ALL_WIDGET_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {WIDGET_LABELS[type]}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-1.5 top-1/2 -translate-y-1/2 text-[12px] text-on-surface-variant pointer-events-none">
                    expand_more
                  </span>
                </div>
              )}
              <span className="text-[8px] text-on-surface-variant/60 font-headline shrink-0 w-9 text-right">
                {slot.id}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function slotRoleText(role: string): string {
  if (role === 'hero') return 'HERO'
  if (role === 'secondary') return 'SECONDARY'
  if (role === 'tertiary') return 'TERTIARY'
  return role.toUpperCase()
}

function slotRoleClass(role: string): string {
  if (role === 'hero') return 'text-primary bg-primary/10'
  if (role === 'secondary') return 'text-[#00FF88] bg-[#00FF88]/10'
  return 'text-on-surface-variant bg-white/5'
}
