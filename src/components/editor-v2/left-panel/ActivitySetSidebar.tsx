import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../../../store'
import { useFileUpload } from '../../../hooks/useFileUpload'
import { ACTIVITY_TYPE_COLORS } from '../../../lib/constants'
import { formatDistance } from '../../../lib/format'
import type { ActivityRecord } from '../../../types/activitySet'

type SortKey = 'date' | 'distance' | 'elevation'

const TYPE_ICON: Record<string, string> = {
  ride: 'directions_bike',
  run: 'directions_run',
  hike: 'hiking',
  walk: 'directions_walk',
  other: 'map',
}

export function ActivitySetSidebar() {
  const activitySet = useStore((s) => s.activitySet)
  const toggleActivity = useStore((s) => s.toggleActivity)
  const removeActivity = useStore((s) => s.removeActivity)
  const setActiveIds = useStore((s) => s.setActiveIds)
  const selectedActivityId = useStore((s) => s.selectedActivityId)
  const setSelectedActivityId = useStore((s) => s.setSelectedActivityId)
  const { handleFiles } = useFileUpload()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [sortKey, setSortKey] = useState<SortKey>('date')

  const sorted = useMemo(() => {
    if (!activitySet) return [] as ActivityRecord[]
    const copy = [...activitySet.activities]
    if (sortKey === 'date') {
      copy.sort((a, b) => a.startTime.localeCompare(b.startTime))
    } else if (sortKey === 'distance') {
      copy.sort((a, b) => (b.data?.summary.distance ?? 0) - (a.data?.summary.distance ?? 0))
    } else {
      copy.sort(
        (a, b) => (b.data?.summary.elevationGain ?? 0) - (a.data?.summary.elevationGain ?? 0),
      )
    }
    return copy
  }, [activitySet, sortKey])

  useEffect(() => {
    if (!selectedActivityId) return
    const row = listRef.current?.querySelector<HTMLElement>(`[data-activity-id="${CSS.escape(selectedActivityId)}"]`)
    row?.scrollIntoView({ block: 'nearest' })
  }, [selectedActivityId, sorted])

  if (!activitySet) return null

  const activeSet = new Set(activitySet.activeIds)
  const allSelected = activeSet.size === activitySet.activities.length
  const anySelected = activeSet.size > 0

  const toggleAll = () => {
    if (allSelected) {
      setActiveIds([])
    } else {
      setActiveIds(activitySet.activities.filter((a) => !a.parseError && a.data).map((a) => a.id))
    }
  }

  return (
    <section className="space-y-2 border-b border-white/5 pb-1">
      <header className="flex items-center justify-between">
        <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
          Activities ({activitySet.activities.length})
        </label>
        <button
          onClick={toggleAll}
          className="text-[9px] font-headline text-primary hover:underline"
        >
          {allSelected ? 'Clear all' : anySelected ? 'All' : 'All'}
        </button>
      </header>

      <div className="flex items-center gap-2">
        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          className="flex-1 text-[10px] font-headline bg-surface-container-highest/60 border border-white/10 rounded px-2 py-1 text-on-surface outline-none focus:border-primary"
        >
          <option value="date">Sort: Date</option>
          <option value="distance">Sort: Distance</option>
          <option value="elevation">Sort: Elevation</option>
        </select>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="text-[10px] font-headline font-bold text-on-surface-variant hover:text-on-surface border border-white/10 hover:border-white/20 rounded px-2 py-1 transition-colors whitespace-nowrap"
          title="Add more files to this set"
        >
          + Add
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".gpx,.fit,.tcx,.kml"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? [])
            if (files.length) handleFiles(files, { append: true })
            e.target.value = ''
          }}
        />
      </div>

      <ul ref={listRef} className="space-y-0 max-h-[80px] overflow-y-auto pr-1">
        {sorted.map((rec) => {
          const isActive = activeSet.has(rec.id)
          const isErrored = !!rec.parseError
          const isSelected = selectedActivityId === rec.id
          const color = ACTIVITY_TYPE_COLORS[rec.activityType] ?? '#94A3B8'
          const icon = TYPE_ICON[rec.activityType] ?? 'map'
          return (
            <li
              key={rec.id}
              data-activity-id={rec.id}
              onClick={() => setSelectedActivityId(rec.id)}
              className={`flex items-center gap-2 rounded px-1.5 py-1 transition-colors ${
                isSelected
                  ? 'bg-primary/15 ring-1 ring-primary/50'
                  : isErrored
                    ? 'bg-error-container/20'
                    : 'hover:bg-white/5'
              }`}
              title={rec.parseError ?? rec.fileName}
            >
              <input
                type="checkbox"
                checked={isActive}
                disabled={isErrored}
                onChange={() => {
                  setSelectedActivityId(rec.id)
                  toggleActivity(rec.id)
                }}
                onClick={(e) => e.stopPropagation()}
                className="shrink-0 accent-primary cursor-pointer disabled:cursor-not-allowed"
              />
              <span
                className="material-symbols-outlined text-[14px] shrink-0"
                style={{ color: isErrored ? '#F87171' : color }}
              >
                {isErrored ? 'error' : icon}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[9px] font-headline text-on-surface truncate leading-tight">
                  {formatShortDate(rec.startTime)} · {rec.fileName}
                </p>
                <p className="text-[8px] font-headline text-on-surface-variant/70 leading-tight">
                  {isErrored
                    ? rec.parseError
                    : rec.data
                      ? `${formatDistance(rec.data.summary.distance)} km · ${Math.round(rec.data.summary.elevationGain)}m`
                      : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  removeActivity(rec.id)
                }}
                className="shrink-0 text-on-surface-variant/70 hover:text-error transition-colors"
                title="Remove activity"
                aria-label={`Remove ${rec.fileName}`}
              >
                <span className="material-symbols-outlined text-[14px] leading-none">close</span>
              </button>
            </li>
          )
        })}
      </ul>

      {/* Live aggregate footer */}
      <div className="pt-1 border-t border-white/5 grid grid-cols-2 gap-y-1 text-[9px] font-headline">
        <span className="text-on-surface-variant">Total</span>
        <span className="text-right text-on-surface font-bold">
          {activitySet.aggregates.totalDistance.toFixed(1)} km
        </span>
      </div>
    </section>
  )
}

function formatShortDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${d.getFullYear().toString().slice(2)}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
}
