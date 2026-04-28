import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listActivities, type ActivityRecord } from '../../lib/db/local'
import { formatDistance, formatDateTime } from '../../lib/format'

/**
 * Compact strip rendered on the landing page when the user has at least one
 * locally-stored activity. Lets them re-open a recent edit without going
 * through the upload flow first.
 */
export function RecentActivitiesStrip() {
  const navigate = useNavigate()
  const [items, setItems] = useState<ActivityRecord[] | null>(null)

  useEffect(() => {
    listActivities(8).then(setItems)
  }, [])

  if (items === null) return null
  if (items.length === 0) return null

  return (
    <div className="w-full max-w-4xl mx-auto px-6 mb-12">
      <div className="flex items-end justify-between mb-4">
        <div>
          <h2 className="font-headline text-sm font-bold text-on-surface tracking-wider uppercase">
            Recent Activities
          </h2>
          <p className="text-on-surface-variant text-xs mt-0.5">
            Pick up where you left off
          </p>
        </div>
        <button
          onClick={() => navigate('/history')}
          className="text-[11px] font-headline font-bold text-primary hover:brightness-125 uppercase tracking-wider"
        >
          See all →
        </button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 -mx-6 px-6 snap-x">
        {items.map((rec) => (
          <button
            key={rec.id}
            onClick={() => navigate(`/editor?activityId=${encodeURIComponent(rec.id)}`)}
            className="shrink-0 w-[180px] snap-start text-left bg-surface-container-low rounded-lg overflow-hidden border border-white/5 hover:border-primary/40 transition-colors"
          >
            <div className="aspect-[4/3] w-full bg-surface-container relative overflow-hidden">
              {rec.thumbnailDataUrl ? (
                <img
                  src={rec.thumbnailDataUrl}
                  alt={rec.fileName}
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-on-surface-variant">route</span>
                </div>
              )}
            </div>
            <div className="px-2.5 py-2">
              <div className="font-headline text-[11px] font-bold text-on-surface truncate">
                {rec.fileName}
              </div>
              <div className="flex items-center gap-2 mt-1 text-[10px] text-on-surface-variant font-headline">
                <span>{formatDistance(rec.distanceM)} km</span>
                {rec.startTime && (
                  <>
                    <span className="opacity-50">·</span>
                    <span className="truncate">{formatDateTime(rec.startTime).slice(0, 10)}</span>
                  </>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
