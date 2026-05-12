import { useStore } from '../../../store'
import { getWidgetValue } from '../../../lib/widgetValue'
import { STYLE_PRESETS } from '../../../templates/presets'
import type { ResolvedSlot } from '../../../templates/types'
import type { WidgetType } from '../../../types/canvas'

interface SlotViewProps {
  resolved: ResolvedSlot
  assignment: WidgetType | null
  isSelected: boolean
  onSelect: (e: React.MouseEvent) => void
  /** When true (inside Rnd), fill parent instead of using absolute pixel coords. */
  embedded?: boolean
}

/**
 * Renders a single metric slot driven entirely by its ResolvedSlot geometry
 * and the currently-assigned WidgetType. Typography is role-derived (hero /
 * secondary / tertiary) with unit rendered at 18% of the value font size so
 * the KM/BPM/KCAL chips scale with the main number.
 *
 * Empty assignment (`null`) is hidden.
 */
export function SlotView({
  resolved,
  assignment,
  isSelected,
  onSelect,
  embedded = false,
}: SlotViewProps) {
  const activity = useStore((s) => s.activity)
  const presetId = useStore((s) => s.stylePresetId)
  const trailColor = useStore((s) => s.trailStyle.color)
  const fontColor = useStore((s) => s.fontColor)
  const fontSizeScale = useStore((s) => s.fontSizeScale)
  const fontVisible = useStore((s) => s.fontVisible)
  const canvasSize = useStore((s) => s.canvasSize)
  const preset = STYLE_PRESETS[presetId]
  const primaryColor = fontColor ?? trailColor
  const detailColor = primaryColor

  if (!activity) return null
  // When fonts hidden, still show placeholder but hide assigned values
  if (!fontVisible && assignment) return null

  const { slot, px } = resolved
  const roleScale = slot.role === 'hero' ? fontSizeScale.hero
    : slot.role === 'secondary' ? fontSizeScale.secondary
    : fontSizeScale.tertiary
  const resizeScale = getResizeFontScale(resolved, canvasSize.width, canvasSize.height)
  const fontPx = resolved.fontPx * roleScale * resizeScale

  const sharedStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems:
      slot.textAlign === 'right'
        ? 'flex-end'
        : slot.textAlign === 'left'
          ? 'flex-start'
          : 'center',
    textAlign: slot.textAlign ?? 'center',
    fontFamily: preset.typography.headlineFamily,
    color: primaryColor,
    cursor: 'pointer',
    outline: isSelected ? `1.5px dashed ${primaryColor}` : 'none',
    outlineOffset: 4,
    userSelect: 'none',
    zIndex: 1,
  }

  const style: React.CSSProperties = embedded
    ? { position: 'relative', width: '100%', height: '100%', ...sharedStyle }
    : { position: 'absolute', left: px.x, top: px.y, width: px.w, height: px.h, ...sharedStyle }

  if (!assignment) return null

  const { value, unit, defaultLabel } = getWidgetValue(assignment, activity.summary)
  const labelPx = Math.max(10, fontPx * 0.22)
  const unitPx = Math.max(10, fontPx * 0.18)

  return (
    <div style={style} onClick={onSelect}>
      {slot.role !== 'tertiary' && (
        <div
          style={{
            fontFamily: preset.typography.bodyFamily,
            color: detailColor,
            fontSize: labelPx,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            wordBreak: 'keep-all',
            marginBottom: fontPx * 0.08,
            fontWeight: 500,
          }}
        >
          {defaultLabel}
        </div>
      )}
      <div
        style={{
          fontSize: fontPx,
          lineHeight: 1,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'baseline',
          flexWrap: 'nowrap',
          gap: fontPx * 0.12,
          whiteSpace: 'nowrap',
        }}
      >
        {value}
        {unit && (
          <span
            style={{
              fontSize: unitPx,
              color: detailColor,
              fontWeight: 500,
              fontFamily: preset.typography.bodyFamily,
              letterSpacing: '0.08em',
              whiteSpace: 'nowrap',
            }}
          >
            {unit}
          </span>
        )}
      </div>
      {slot.role === 'tertiary' && (
        <div
          style={{
            fontFamily: preset.typography.bodyFamily,
            color: detailColor,
            fontSize: labelPx,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            wordBreak: 'keep-all',
            marginTop: fontPx * 0.15,
            fontWeight: 500,
          }}
        >
          {defaultLabel}
        </div>
      )}
    </div>
  )
}

function getResizeFontScale(resolved: ResolvedSlot, canvasW: number, canvasH: number): number {
  const baseW = resolved.slot.rect.w * canvasW
  const baseH = resolved.slot.rect.h * canvasH
  if (baseW <= 0 || baseH <= 0) return 1
  const widthRatio = resolved.px.w / baseW
  const heightRatio = resolved.px.h / baseH
  if (!Number.isFinite(widthRatio) || !Number.isFinite(heightRatio)) return 1
  return Math.max(0.35, Math.min(4, Math.sqrt(widthRatio * heightRatio)))
}
