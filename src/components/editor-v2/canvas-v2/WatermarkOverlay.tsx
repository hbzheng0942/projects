import { useStore } from '../../../store'
import { STYLE_PRESETS } from '../../../templates/presets'
import { TEMPLATES } from '../../../templates/templates'
import type { SportType } from '../../../types/canvas'
import { usePermissions } from '../../../hooks/usePermissions'

const SPORT_ICONS: Record<SportType, string> = {
  cycling: 'directions_bike',
  running: 'directions_run',
  hiking: 'hiking',
  other: 'route',
}

export function WatermarkOverlay() {
  const sportType = useStore((s) => s.sportType)
  const uploadMode = useStore((s) => s.uploadMode)
  const stylePresetId = useStore((s) => s.stylePresetId)
  const templateId = useStore((s) => s.templateId)
  const canvasSize = useStore((s) => s.canvasSize)
  const removeWatermark = useStore((s) => s.removeWatermark)
  const { isPro } = usePermissions()
  const preset = STYLE_PRESETS[stylePresetId]
  const template = TEMPLATES[templateId]
  const color = preset?.typography?.onSurfaceColor ?? '#FFFFFF'

  if (removeWatermark && isPro) return null

  const position = uploadMode === 'multi'
    ? { x: 0.90, y: 0.965 }
    : template.watermarkPositions[canvasSize.preset]

  return (
    <div
      className="absolute flex items-center gap-1.5 pointer-events-none select-none"
      style={{
        left: `${position.x * 100}%`,
        top: `${position.y * 100}%`,
        transform: 'translate(-50%, -50%)',
        color,
        zIndex: 17,
      }}
    >
      <span className="material-symbols-outlined text-[22px]">{SPORT_ICONS[sportType]}</span>
      <span
        className="font-headline font-bold uppercase tracking-widest"
        style={{ fontSize: '22px' }}
      >
        TrailSnap
      </span>
    </div>
  )
}
