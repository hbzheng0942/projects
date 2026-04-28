import type { ResolvedLayout, ResolvedSlot } from '../../../templates/types'

export type AlignOp =
  | 'left'
  | 'center'
  | 'right'
  | 'top'
  | 'middle'
  | 'bottom'
  | 'distribute-h'
  | 'distribute-v'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Bounding box that encloses every supplied slot rect. */
export function selectionBBox(slots: ResolvedSlot[]): Rect {
  if (slots.length === 0) return { x: 0, y: 0, w: 0, h: 0 }
  const xs = slots.map((s) => s.px.x)
  const ys = slots.map((s) => s.px.y)
  const rs = slots.map((s) => s.px.x + s.px.w)
  const bs = slots.map((s) => s.px.y + s.px.h)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...rs) - x, h: Math.max(...bs) - y }
}

/**
 * Given the live layout, the selection, and an alignment op, compute new pixel
 * overrides keyed by slot ID. Returned overrides are absolute (x,y,w,h) just
 * like entries in `slotOverrides`.
 *
 *  - left/center/right snap each rect's x within the bounding box.
 *  - top/middle/bottom snap each rect's y within the bounding box.
 *  - distribute-h equalises horizontal gaps between the leftmost and rightmost
 *    selected slots; does nothing for fewer than 3 slots.
 *  - distribute-v is the vertical counterpart.
 */
export function computeAlignment(
  op: AlignOp,
  selectedIds: string[],
  layout: ResolvedLayout,
): Record<string, Rect> {
  const slots = selectedIds
    .map((id) => layout[id])
    .filter((s): s is ResolvedSlot => Boolean(s))
  if (slots.length < 2) return {}

  const box = selectionBBox(slots)
  const out: Record<string, Rect> = {}

  switch (op) {
    case 'left':
      for (const s of slots) out[s.slot.id] = { ...s.px, x: box.x }
      break
    case 'center':
      for (const s of slots)
        out[s.slot.id] = { ...s.px, x: Math.round(box.x + (box.w - s.px.w) / 2) }
      break
    case 'right':
      for (const s of slots) out[s.slot.id] = { ...s.px, x: box.x + box.w - s.px.w }
      break
    case 'top':
      for (const s of slots) out[s.slot.id] = { ...s.px, y: box.y }
      break
    case 'middle':
      for (const s of slots)
        out[s.slot.id] = { ...s.px, y: Math.round(box.y + (box.h - s.px.h) / 2) }
      break
    case 'bottom':
      for (const s of slots) out[s.slot.id] = { ...s.px, y: box.y + box.h - s.px.h }
      break
    case 'distribute-h': {
      if (slots.length < 3) return {}
      const sorted = [...slots].sort((a, b) => a.px.x - b.px.x)
      const first = sorted[0].px
      const last = sorted[sorted.length - 1].px
      const span = last.x + last.w - first.x
      const totalW = sorted.reduce((acc, s) => acc + s.px.w, 0)
      const gap = (span - totalW) / (sorted.length - 1)
      let cursor = first.x
      for (const s of sorted) {
        out[s.slot.id] = { ...s.px, x: Math.round(cursor) }
        cursor += s.px.w + gap
      }
      break
    }
    case 'distribute-v': {
      if (slots.length < 3) return {}
      const sorted = [...slots].sort((a, b) => a.px.y - b.px.y)
      const first = sorted[0].px
      const last = sorted[sorted.length - 1].px
      const span = last.y + last.h - first.y
      const totalH = sorted.reduce((acc, s) => acc + s.px.h, 0)
      const gap = (span - totalH) / (sorted.length - 1)
      let cursor = first.y
      for (const s of sorted) {
        out[s.slot.id] = { ...s.px, y: Math.round(cursor) }
        cursor += s.px.h + gap
      }
      break
    }
  }
  return out
}

/**
 * Proportional scale around a bbox center: given a multiplier derived from the
 * user's resize gesture on the group handle, scale each slot's x/y/w/h so the
 * whole selection grows/shrinks around its center while preserving relative
 * offsets.
 */
export function scaleSelection(
  slots: ResolvedSlot[],
  factor: number,
): Record<string, Rect> {
  const box = selectionBBox(slots)
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  const out: Record<string, Rect> = {}
  for (const s of slots) {
    const nw = s.px.w * factor
    const nh = s.px.h * factor
    const dx = (s.px.x + s.px.w / 2 - cx) * factor
    const dy = (s.px.y + s.px.h / 2 - cy) * factor
    out[s.slot.id] = {
      x: Math.round(cx + dx - nw / 2),
      y: Math.round(cy + dy - nh / 2),
      w: Math.round(nw),
      h: Math.round(nh),
    }
  }
  return out
}
