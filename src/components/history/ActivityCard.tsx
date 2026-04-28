import { useEffect, useState } from 'react'
import { formatDistance, formatDuration, formatDateTime } from '../../lib/format'
import { getLatestCardForActivity, type ActivityRecord } from '../../lib/db/local'

const SPORT_ICONS: Record<string, string> = {
  cycling: 'directions_bike',
  ride: 'directions_bike',
  running: 'directions_run',
  run: 'directions_run',
  hiking: 'hiking',
  hike: 'hiking',
  walking: 'directions_walk',
  walk: 'directions_walk',
}

function sportIcon(sport: string | null): string {
  if (!sport) return 'route'
  return SPORT_ICONS[sport.toLowerCase()] ?? 'route'
}

interface Props {
  rec: ActivityRecord
  onOpen: (id: string) => void
  onDelete: (id: string) => void
}

/** Single tile in the history grid. */
export function ActivityCard({ rec, onOpen, onDelete }: Props) {
  // Prefer the rendered card thumbnail (set after first export) over the
  // synthesised polyline. Falls back to activity.thumbnailDataUrl, which is
  // always populated at upload time.
  const [thumbnail, setThumbnail] = useState<string | null>(rec.thumbnailDataUrl)

  useEffect(() => {
    let cancelled = false
    getLatestCardForActivity(rec.id).then((card) => {
      if (cancelled) return
      if (card?.thumbnailDataUrl) setThumbnail(card.thumbnailDataUrl)
    })
    return () => {
      cancelled = true
    }
  }, [rec.id])

  const distanceKm = formatDistance(rec.distanceM)
  const duration = formatDuration(rec.durationS || 0)
  const date = rec.startTime ? formatDateTime(rec.startTime) : ''

  return (
    <div className="group relative bg-surface-container-low rounded-xl overflow-hidden border border-white/5 hover:border-primary/40 transition-colors">
      <button
        onClick={() => onOpen(rec.id)}
        className="block w-full text-left"
      >
        <div className="aspect-[4/3] w-full bg-surface-container relative overflow-hidden">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={rec.fileName}
              className="w-full h-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="material-symbols-outlined text-on-surface-variant text-4xl">route</span>
            </div>
          )}
          <div className="absolute top-2 left-2 bg-black/55 backdrop-blur-sm rounded-full px-2 py-0.5 flex items-center gap-1 text-[10px] text-white font-headline uppercase tracking-wider">
            <span className="material-symbols-outlined text-[12px]">{sportIcon(rec.sportType)}</span>
            {rec.sportType ?? 'activity'}
          </div>
        </div>

        <div className="px-3 py-2.5">
          <div className="font-headline text-[13px] font-bold text-on-surface truncate">
            {rec.fileName}
          </div>
          {date && (
            <div className="text-[10px] text-on-surface-variant font-headline mt-0.5">
              {date}
            </div>
          )}
          <div className="flex items-center gap-3 mt-2 text-[11px] text-on-surface-variant font-headline">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">distance</span>
              {distanceKm} km
            </span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">schedule</span>
              {duration}
            </span>
          </div>
        </div>
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation()
          if (window.confirm(`Remove "${rec.fileName}" from your history?`)) {
            onDelete(rec.id)
          }
        }}
        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/55 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/80"
        title="Delete from history"
      >
        <span className="material-symbols-outlined text-[16px]">delete</span>
      </button>
    </div>
  )
}
