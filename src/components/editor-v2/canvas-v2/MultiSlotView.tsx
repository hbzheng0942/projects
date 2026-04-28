import { useStore } from '../../../store'
import { STYLE_PRESETS } from '../../../templates/presets'
import type { ResolvedSlot } from '../../../templates/types'
import { getMultiWidgetValue, type MultiWidgetType } from '../../../lib/multiWidgetValue'

interface MultiSlotViewProps {
  resolved: ResolvedSlot
  assignment: MultiWidgetType | null
  isSelected: boolean
  onSelect: (e: React.MouseEvent) => void
  onAssignRequest?: () => void
  embedded?: boolean
}

/**
 * Aggregate-scoped counterpart to SlotView. Renders the currently-assigned
 * MultiWidgetType against the activitySet aggregates. Typography and layout
 * deliberately mirror SlotView so mixed canvases look consistent.
 */
export function MultiSlotView({
  resolved,
  assignment,
  isSelected,
  onSelect,
  onAssignRequest,
  embedded = false,
}: MultiSlotViewProps) {
  const activitySet = useStore((s) => s.activitySet)
  const presetId = useStore((s) => s.stylePresetId)
  const trailColor = useStore((s) => s.trailStyle.color)
  const fontColor = useStore((s) => s.fontColor)
  const fontSizeScale = useStore((s) => s.fontSizeScale)
  const fontVisible = useStore((s) => s.fontVisible)
  const preset = STYLE_PRESETS[presetId]
  const primaryColor = fontColor ?? trailColor

  if (!activitySet) return null
  if (!fontVisible && assignment) return null

  const { slot, px } = resolved
  const roleScale = slot.role === 'hero' ? fontSizeScale.hero
    : slot.role === 'secondary' ? fontSizeScale.secondary
    : fontSizeScale.tertiary
  const fontPx = resolved.fontPx * roleScale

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

  if (!assignment) {
    return (
      <div
        style={{
          ...style,
          color: preset.typography.onSurfaceColor,
          opacity: 0.5,
          border: `1px dashed ${preset.typography.onSurfaceColor}`,
          borderRadius: 8,
          fontSize: Math.max(12, fontPx * 0.35),
          fontFamily: preset.typography.bodyFamily,
        }}
        onClick={(e) => {
          onSelect(e)
          onAssignRequest?.()
        }}
      >
        + Add metric
      </div>
    )
  }

  const rendered = getMultiWidgetValue(assignment, activitySet.aggregates)
  if (!rendered) return null
  const { value, unit, defaultLabel } = rendered
  const labelPx = Math.max(10, fontPx * 0.22)
  const unitPx = Math.max(10, fontPx * 0.18)

  return (
    <div style={style} onClick={onSelect}>
      {slot.role !== 'tertiary' && (
        <div
          style={{
            fontFamily: preset.typography.bodyFamily,
            color: preset.typography.onSurfaceColor,
            fontSize: labelPx,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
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
          gap: fontPx * 0.12,
        }}
      >
        {value}
        {unit && (
          <span
            style={{
              fontSize: unitPx,
              color: preset.typography.onSurfaceColor,
              fontWeight: 500,
              fontFamily: preset.typography.bodyFamily,
              letterSpacing: '0.08em',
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
            color: preset.typography.onSurfaceColor,
            fontSize: labelPx,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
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
