import { useNavigate } from 'react-router-dom'
import type { ActivityRow } from '../../lib/cloud/activities'
import { formatDistance, formatDuration, formatDateTime } from '../../lib/format'

interface Props {
  row: ActivityRow
}

export function ActivityCard({ row }: Props) {
  const navigate = useNavigate()

  return (
    <button
      onClick={() => navigate(`/editor?activityId=${encodeURIComponent(row.id)}`)}
      className="group relative overflow-hidden rounded-xl bg-surface-container border border-white/5 hover:border-primary/40 transition-all text-left"
    >
      <div className="aspect-[3/4] w-full bg-surface-container-highest overflow-hidden">
        {row.thumbnail_url ? (
          <img
            src={row.thumbnail_url}
            alt={row.file_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined text-[40px]">route</span>
          </div>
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
