import type { StylePreset } from '../../../templates/types'
import type { UploadMode } from '../../../types/activitySet'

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
  const trail = preset.trail.color
  const line = {
    stroke: trail,
    strokeWidth: 2.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  }

  return (
    <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none">
      {uploadMode === 'single' && hint === 'cinematic-band' && (
        <>
          <rect x="8" y="10" width="40" height="10" rx="2" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
          <rect x="8" y="34" width="84" height="28" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.12)" />
          <path d="M8 78 L22 72 L36 67 L50 58 L66 48 L80 37 L92 22" {...line} />
          <rect x="8" y="84" width="20" height="4" rx="2" fill="rgba(255,255,255,0.18)" />
          <rect x="40" y="84" width="20" height="4" rx="2" fill="rgba(255,255,255,0.18)" />
          <rect x="72" y="84" width="20" height="4" rx="2" fill="rgba(255,255,255,0.18)" />
        </>
      )}
      {uploadMode === 'single' && hint === 'horizon-strip' && (
        <>
          <rect x="8" y="18" width="84" height="12" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="8" y="40" width="84" height="18" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.12)" />
          <path d="M10 72 L28 70 L44 64 L60 55 L76 42 L92 28" {...line} />
          <rect x="8" y="82" width="28" height="5" rx="2" fill="rgba(255,255,255,0.18)" />
        </>
      )}
      {uploadMode === 'single' && hint === 'terrain-ledger' && (
        <>
          <rect x="8" y="12" width="84" height="10" rx="2" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
          {Array.from({ length: 4 }).map((_, i) => (
            <rect key={i} x="8" y={30 + i * 12} width="84" height="7" rx="2" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.13)" />
          ))}
          <path d="M12 80 L24 74 L36 69 L50 60 L66 49 L80 38" {...line} />
        </>
      )}
      {uploadMode === 'single' && hint === 'minimal' && (
        <>
          <path d="M16 74 L34 66 L52 54 L68 38 L84 22" {...line} />
          <rect x="12" y="14" width="20" height="5" rx="2" fill="rgba(255,255,255,0.18)" />
          <rect x="68" y="82" width="20" height="4" rx="2" fill="rgba(255,255,255,0.12)" />
        </>
      )}
      {uploadMode === 'single' && hint === 'diagonal-hero' && (
        <>
          <polygon points="8,78 8,22 54,22 92,60 92,78" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.12)" />
          <path d="M12 72 L28 64 L40 54 L56 44 L72 34 L88 24" {...line} />
          <rect x="10" y="10" width="22" height="5" rx="2" fill="rgba(255,255,255,0.18)" />
        </>
      )}
      {uploadMode === 'single' && hint === 'postcard' && (
        <>
          <rect x="10" y="18" width="58" height="36" rx="2" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.13)" />
          <rect x="72" y="24" width="18" height="10" rx="2" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
          <path d="M14 70 L28 66 L42 58 L56 47 L70 39 L86 30" {...line} />
          <rect x="10" y="82" width="26" height="4" rx="2" fill="rgba(255,255,255,0.16)" />
        </>
      )}
      {uploadMode === 'single' && hint === 'route-chip' && (
        <>
          <rect x="8" y="18" width="34" height="22" rx="2" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.13)" />
          <rect x="50" y="22" width="38" height="10" rx="2" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
          <path d="M10 74 L24 71 L36 66 L50 58 L66 48 L82 34" {...line} />
          <rect x="50" y="38" width="28" height="7" rx="2" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.13)" />
        </>
      )}
      {uploadMode === 'single' && hint === 'atlas-grid' && (
        <>
          <rect x="8" y="10" width="84" height="9" rx="2" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
          {Array.from({ length: 6 }).map((_, i) => {
            const col = i % 3
            const row = Math.floor(i / 3)
            return <rect key={i} x={8 + col * 28} y={28 + row * 20} width="20" height="14" rx="2" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.13)" />
          })}
        </>
      )}
      {uploadMode === 'single' && hint === 'pulse-columns' && (
        <>
          <rect x="10" y="18" width="18" height="48" rx="2" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.13)" />
          <rect x="41" y="18" width="18" height="48" rx="2" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.13)" />
          <rect x="72" y="18" width="18" height="48" rx="2" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.13)" />
          <path d="M10 78 L24 72 L38 62 L52 54 L68 46 L90 28" {...line} />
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
      {!hint && <polyline points="8,78 20,70 34,66 48,60 62,54 74,42 84,28 92,16" {...line} />}
    </svg>
  )
}
