import type { CanvasSize } from '../types/canvas'
import type { ResolvedLayout, ResolvedSlot, Slot } from './types'
import type { MultiLayoutTemplate } from '../types/activitySet'
import { MULTI_TEMPLATES } from './multiTemplates'

/** Resolve a multi-activity template + canvas size → absolute-pixel layout. */
export function resolveMultiLayout(
  templateId: MultiLayoutTemplate,
  canvas: CanvasSize,
): ResolvedLayout {
  const tmpl = MULTI_TEMPLATES[templateId]
  const layout = tmpl.layouts[canvas.preset]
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
  const fontPx = Math.round(baseFontPx(slot.role, canvas, px) * (slot.fontScale ?? 1))
  return { slot, px, fontPx }
}

/**
 * Font size caps the canvas-derived target against the slot's own box so
 * labels never overflow a narrow slot (e.g. the timeline ribbon header
 * where hero role lives in a 10%-tall strip). The slot height is the
 * binding constraint; width acts as a secondary clamp for single-line roles.
 */
function baseFontPx(role: Slot['role'], canvas: CanvasSize, px: { w: number; h: number }): number {
  const ref = Math.min(canvas.width, canvas.height)
  let canvasTarget: number
  let heightCap: number
  let widthCap: number
  switch (role) {
    case 'hero':
      canvasTarget = ref * 0.075
      // Hero prints two lines (label + big number). Keep value ≤ ~60% of box height.
      heightCap = px.h * 0.60
      widthCap = px.w * 0.22
      break
    case 'secondary':
      canvasTarget = ref * 0.035
      heightCap = px.h * 0.75
      widthCap = px.w * 0.18
      break
    case 'tertiary':
      canvasTarget = ref * 0.025
      heightCap = px.h * 0.55
      widthCap = px.w * 0.22
      break
    case 'map':
    default:
      return 0
  }
  return Math.max(10, Math.min(canvasTarget, heightCap, widthCap))
}
