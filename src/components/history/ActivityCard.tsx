import { useNavigate } from 'react-router-dom'
import type { ActivityRow } from '../../lib/cloud/activities'
import type { CardRow } from '../../lib/cloud/cards'
import { formatDistance, formatDuration, formatDateTime } from '../../lib/format'

interface Props {
  row: ActivityRow
  card: CardRow | null
}

export function ActivityCard({ row, card }: Props) {
  const navigate = useNavigate()
  const isDraft = !card?.thumbnail_url
  const thumbUrl = card?.thumbnail_url ?? null

  return (
    <button
      onClick={() => navigate(`/editor?activityId=${encodeURIComponent(row.id)}`)}
      className="group relative overflow-hidden rounded-xl bg-surface-container border border-white/5 hover:border-primary/40 transition-all text-left"
    >
      <div className="max-h-24 aspect-[1/1] w-full bg-surface-container-highest overflow-hidden relative">
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={row.file_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined text-[40px]">route</span>
          </div>
        )}
        {isDraft && (
          <span className="absolute top-2 left-2 bg-surface-container/90 text-on-surface-variant font-headline font-bold text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full border border-white/10">
            Draft
          </span>
        )}
      </div>
      <div className="px-3 py-2.5 space-y-0.5">
        <div className="text-sm font-headline font-bold text-on-surface truncate">
          {row.file_name}
        </div>
        <div className="flex items-center gap-3 text-[10px] text-on-surface-variant font-headline uppercase tracking-wider">
          {row.distance_m != null && (
            <span>{formatDistance(row.distance_m)} km</span>
          )}
          {row.duration_s != null && (
            <span>{formatDuration(row.duration_s)}</span>
          )}
          {row.start_time && <span>{formatDateTime(row.start_time)}</span>}
        </div>
      </div>
    </button>
  )
}
