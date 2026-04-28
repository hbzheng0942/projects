import type {
  Template,
  TemplateId,
  ResolvedSlot,
  ResolvedLayout,
  Slot,
} from './types'
import type { CanvasSize, WidgetType } from '../types/canvas'
import { TEMPLATES } from './templates'

/**
 * Resolver: template + canvas size → absolute-pixel layout.
 *
 * Typography is derived from slot.role with an optional per-slot fontScale.
 * Safe-area clamping is NOT applied here; templates already hand-tune rects
 * to stay inside a safe margin. Clamping was considered but would silently
 * distort hand-tuned layouts — better to keep rects as the designer intended.
 */

export function resolveLayout(
  template: Template,
  canvas: CanvasSize,
): ResolvedLayout {
  const layout = template.layouts[canvas.preset]
  const result: ResolvedLayout = {}
  for (const slot of layout.slots) {
    result[slot.id] = resolveSlot(slot, canvas)
  }
  return result
}

function resolveSlot(slot: Slot, canvas: CanvasSize): ResolvedSlot {
  const px = {
    x: Math.round(slot.rect.x * canvas.width),
    y: Math.round(slot.rect.y * canvas.height),
    w: Math.round(slot.rect.w * canvas.width),
    h: Math.round(slot.rect.h * canvas.height),
  }
  const fontPx = Math.round(baseFontPx(slot.role, canvas) * (slot.fontScale ?? 1))
  return { slot, px, fontPx }
}

function baseFontPx(role: Slot['role'], canvas: CanvasSize): number {
  // Reference = min(width, height) so fonts don't blow up on 9:16 canvases.
  // This keeps hero/sec/tert at 81/38/27 px across all current canvas presets.
  const ref = Math.min(canvas.width, canvas.height)
  switch (role) {
    case 'hero':
      return ref * 0.075
    case 'secondary':
      return ref * 0.035
    case 'tertiary':
      return ref * 0.025
    case 'map':
    default:
      return 0
  }
}

/**
 * When the user switches templates we want to preserve their metric choices
 * as much as possible. Strategy:
 *
 *   1. Same slot ID + same role → keep assignment.
 *   2. Otherwise, walk the new template's slots in role priority order
 *      (hero → secondary → tertiary) and fill each with the best leftover
 *      metric from the previous assignments, preferring identical role
 *      moves first.
 *   3. Any leftover assignments that don't fit are dropped and stored in
 *      `detached` so switching back restores them within the session.
 */
export function migrateAssignments(
  prevAssignments: Record<string, WidgetType | null>,
  prevTemplateId: TemplateId,
  nextTemplateId: TemplateId,
): {
  next: Record<string, WidgetType | null>
  detached: WidgetType[]
} {
  const prev = TEMPLATES[prevTemplateId]
  const next = TEMPLATES[nextTemplateId]

  // Use the 1:1 layout as canonical role layout since slot IDs & roles match
  // across aspect ratios within a template.
  const nextSlots = next.layouts['1:1'].slots.filter((s) => s.role !== 'map')
  const prevSlots = prev.layouts['1:1'].slots.filter((s) => s.role !== 'map')

  const nextAssignments: Record<string, WidgetType | null> = {}
  for (const s of nextSlots) nextAssignments[s.id] = null

  // Collect previous metric assignments in a priority list
  const carry: { type: WidgetType; prevRole: Slot['role'] }[] = []
  for (const s of prevSlots) {
    const t = prevAssignments[s.id]
    if (t) carry.push({ type: t, prevRole: s.role })
  }

  // Pass 1: exact-role match
  for (const s of nextSlots) {
    const i = carry.findIndex((c) => c.prevRole === s.role)
    if (i >= 0) {
      nextAssignments[s.id] = carry[i].type
      carry.splice(i, 1)
    }
  }

  // Pass 2: fill any remaining empty slots with any leftover carry items
  for (const s of nextSlots) {
    if (nextAssignments[s.id]) continue
    if (carry.length === 0) break
    nextAssignments[s.id] = carry[0].type
    carry.shift()
  }

  // Fallback: for still-empty slots, use the template's own defaults
  for (const s of nextSlots) {
    if (nextAssignments[s.id]) continue
    const def = next.defaults[s.id]
    if (def) nextAssignments[s.id] = def
  }

  return {
    next: nextAssignments,
    detached: carry.map((c) => c.type),
  }
}

/**
 * Seed the slot-assignment map when a template is first picked (no prior
 * assignments to migrate). Uses the template's own defaults.
 */
export function seedAssignments(
  templateId: TemplateId,
): Record<string, WidgetType | null> {
  const tmpl = TEMPLATES[templateId]
  const slots = tmpl.layouts['1:1'].slots.filter((s) => s.role !== 'map')
  const out: Record<string, WidgetType | null> = {}
  for (const s of slots) {
    out[s.id] = tmpl.defaults[s.id] ?? null
  }
  return out
}
