import { TEMPLATES } from '../../../templates/templates'
import type { StylePreset, TemplateId } from '../../../templates/types'
import type { UploadMode } from '../../../types/activitySet'
import { resolveStylePreset } from '../../../templates/resolveStylePreset'

function isTemplateId(value: string | undefined): value is TemplateId {
  return !!value && value in TEMPLATES
}

export function PresetArtwork({
  preset,
  uploadMode,
  className = 'absolute inset-0 w-full h-full opacity-80',
}: {
  preset: StylePreset
  uploadMode: UploadMode
  className?: string
}) {
  const hint = uploadMode === 'multi' ? preset.multiLayoutHint : preset.layoutHint
  const trail = resolveStylePreset(preset, uploadMode).trail.color
  const line = {
    stroke: trail,
    strokeWidth: 2.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  }

  const singleSlots = uploadMode === 'single' && isTemplateId(hint) ? TEMPLATES[hint].layouts['3:4'].slots : null
  const mapSlot = singleSlots?.find((slot) => slot.role === 'map')

  return (
    <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none">
      {singleSlots && (
        <>
          {singleSlots.map((slot, idx) => {
            const x = slot.rect.x * 100
            const y = slot.rect.y * 100
            const w = slot.rect.w * 100
            const h = slot.rect.h * 100
            const fill =
              slot.role === 'map'
                ? 'rgba(255,255,255,0.10)'
                : slot.role === 'hero'
                  ? 'rgba(255,255,255,0.16)'
                  : slot.role === 'secondary'
                    ? 'rgba(255,255,255,0.10)'
                    : 'rgba(255,255,255,0.08)'
            return (
              <rect
                key={`${slot.id}-${idx}`}
                x={x}
                y={y}
                width={w}
                height={h}
                rx="2"
                fill={fill}
                stroke="rgba(255,255,255,0.18)"
              />
            )
          })}
          {mapSlot && (
            <path
              d={`M ${mapSlot.rect.x * 100 + mapSlot.rect.w * 100 * 0.08} ${mapSlot.rect.y * 100 + mapSlot.rect.h * 100 * 0.82} L ${mapSlot.rect.x * 100 + mapSlot.rect.w * 100 * 0.24} ${mapSlot.rect.y * 100 + mapSlot.rect.h * 100 * 0.74} L ${mapSlot.rect.x * 100 + mapSlot.rect.w * 100 * 0.40} ${mapSlot.rect.y * 100 + mapSlot.rect.h * 100 * 0.66} L ${mapSlot.rect.x * 100 + mapSlot.rect.w * 100 * 0.56} ${mapSlot.rect.y * 100 + mapSlot.rect.h * 100 * 0.52} L ${mapSlot.rect.x * 100 + mapSlot.rect.w * 100 * 0.72} ${mapSlot.rect.y * 100 + mapSlot.rect.h * 100 * 0.36} L ${mapSlot.rect.x * 100 + mapSlot.rect.w * 100 * 0.90} ${mapSlot.rect.y * 100 + mapSlot.rect.h * 100 * 0.20}`}
              {...line}
            />
          )}
        </>
      )}

      {uploadMode === 'multi' && (hint === 'atlas_wall' || hint === 'grid_atlas') && (
        <>
          {Array.from({ length: 9 }).map((_, i) => {
            const col = i % 3
            const row = Math.floor(i / 3)
            return <rect key={i} x={8 + col * 28} y={26 + row * 18} width="20" height="14" rx="2" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
          })}
        </>
      )}
      {uploadMode === 'multi' && (hint === 'cinematic_band' || hint === 'timeline_ribbon') && (
        <>
          {Array.from({ length: 6 }).map((_, i) => (
            <polyline key={i} points={`${8 + i * 15},54 ${12 + i * 15},49 ${17 + i * 15},52 ${21 + i * 15},45`} {...line} />
          ))}
          <path d="M8 82 L20 80 L34 77 L48 72 L62 66 L78 58 L92 52" stroke={trail} strokeWidth="1.8" fill="none" opacity="0.9" />
        </>
      )}
      {uploadMode === 'multi' && hint === 'ledger_focus' && (
        <>
          {Array.from({ length: 5 }).map((_, i) => (
            <rect key={i} x="8" y={34 + i * 10} width="84" height="7" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          ))}
        </>
      )}
      {uploadMode === 'multi' && hint === 'route_radar' && (
        <>
          <circle cx="50" cy="52" r="24" fill="none" stroke="rgba(255,255,255,0.16)" />
          <polyline points="14,28 21,31 18,38 14,28" {...line} />
          <polyline points="78,28 85,31 82,38 78,28" {...line} />
          <polyline points="14,66 21,69 18,76 14,66" {...line} />
          <polyline points="78,66 85,69 82,76 78,66" {...line} />
        </>
      )}
      {uploadMode === 'multi' && hint === 'twin_panorama' && (
        <>
          <rect x="8" y="28" width="84" height="14" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="8" y="50" width="84" height="22" rx="2" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.18)" />
          <path d="M12 61 L24 58 L36 62 L48 56 L62 60 L74 54 L88 58" stroke={trail} strokeWidth="2" fill="none" opacity="0.9" />
        </>
      )}
      {uploadMode === 'multi' && hint === 'contour_columns' && (
        <>
          <polyline points="16,34 20,30 22,38 24,28" {...line} />
          <polyline points="16,54 20,50 22,58 24,48" {...line} />
          <polyline points="76,40 80,36 82,44 84,34" {...line} />
          <polyline points="76,60 80,56 82,64 84,54" {...line} />
          <polyline points="46,24 50,20 54,28 58,18 62,26" {...line} />
        </>
      )}
      {uploadMode === 'multi' && hint === 'signal_cards' && (
        <>
          <rect x="8" y="30" width="38" height="24" rx="2" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.18)" />
          <rect x="54" y="30" width="16" height="11" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="76" y="30" width="16" height="11" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="54" y="45" width="16" height="11" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="76" y="45" width="16" height="11" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
        </>
      )}
      {uploadMode === 'multi' && hint === 'elevation_story' && (
        <>
          <rect x="8" y="28" width="24" height="18" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="38" y="28" width="24" height="18" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="68" y="28" width="24" height="18" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <path d="M8 72 L20 69 L34 66 L48 59 L62 54 L78 49 L92 42" stroke={trail} strokeWidth="2" fill="none" opacity="0.95" />
        </>
      )}
      {uploadMode === 'multi' && hint === 'chrono_columns' && (
        <>
          {Array.from({ length: 4 }).map((_, i) => (
            <rect key={i} x={10 + i * 21} y={28 + (i % 2) * 4} width="16" height="18" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          ))}
          {Array.from({ length: 4 }).map((_, i) => (
            <rect key={`b-${i}`} x={10 + i * 21} y={50 - (i % 2) * 4} width="16" height="18" rx="2" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.18)" />
          ))}
        </>
      )}
      {uploadMode === 'multi' && hint === 'summit_board' && (
        <>
          <rect x="18" y="30" width="64" height="16" rx="2" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.18)" />
          <rect x="8" y="52" width="26" height="12" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="37" y="52" width="26" height="12" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="66" y="52" width="26" height="12" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
        </>
      )}
      {!singleSlots && !hint && <polyline points="8,78 20,70 34,66 48,60 62,54 74,42 84,28 92,16" {...line} />}
    </svg>
  )
}
