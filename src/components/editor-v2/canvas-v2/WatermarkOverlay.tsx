import { useStore } from '../../../store'
import { STYLE_PRESETS } from '../../../templates/presets'
import { TEMPLATES } from '../../../templates/templates'
import type { SportType } from '../../../types/canvas'

const SPORT_ICONS: Record<SportType, string> = {
  cycling: 'directions_bike',
  running: 'directions_run',
  hiking: 'hiking',
  other: 'route',
}

export function WatermarkOverlay() {
  const sportType = useStore((s) => s.sportType)
  const stylePresetId = useStore((s) => s.stylePresetId)
  const templateId = useStore((s) => s.templateId)
  const canvasSize = useStore((s) => s.canvasSize)
  const preset = STYLE_PRESETS[stylePresetId]
  const template = TEMPLATES[templateId]
  const color = preset?.typography?.onSurfaceColor ?? '#FFFFFF'

  const position = template.watermarkPositions[canvasSize.preset]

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
