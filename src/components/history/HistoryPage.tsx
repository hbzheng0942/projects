import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../layout/TopNav'
import { ActivityCard } from './ActivityCard'
import { listActivities, deleteActivity, type ActivityRecord } from '../../lib/db/local'

type SportFilter = 'all' | 'cycling' | 'running' | 'hiking' | 'walking' | 'other'

const SPORT_FILTERS: { id: SportFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'cycling', label: 'Cycling' },
  { id: 'running', label: 'Running' },
  { id: 'hiking', label: 'Hiking' },
  { id: 'walking', label: 'Walking' },
  { id: 'other', label: 'Other' },
]

function matchSport(rec: ActivityRecord, filter: SportFilter): boolean {
  if (filter === 'all') return true
  const s = (rec.sportType ?? '').toLowerCase()
  if (filter === 'cycling') return s === 'cycling' || s === 'ride'
  if (filter === 'running') return s === 'running' || s === 'run'
  if (filter === 'hiking') return s === 'hiking' || s === 'hike'
  if (filter === 'walking') return s === 'walking' || s === 'walk'
  return !['cycling', 'ride', 'running', 'run', 'hiking', 'hike', 'walking', 'walk'].includes(s)
}

export function HistoryPage() {
  const navigate = useNavigate()
  const [records, setRecords] = useState<ActivityRecord[] | null>(null)
  const [filter, setFilter] = useState<SportFilter>('all')

  useEffect(() => {
    listActivities().then(setRecords)
  }, [])

  const filtered = useMemo(() => {
    if (!records) return []
    return records.filter((r) => matchSport(r, filter))
  }, [records, filter])

  function handleOpen(id: string) {
    navigate(`/editor?activityId=${encodeURIComponent(id)}`)
  }

  async function handleDelete(id: string) {
    await deleteActivity(id)
    setRecords((cur) => cur?.filter((r) => r.id !== id) ?? null)
  }

  return (
    <div className="min-h-screen overflow-y-auto">
      <TopNav />
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
          <div>
            <h1 className="font-headline text-4xl font-bold text-on-surface">History</h1>
            <p className="text-on-surface-variant text-sm mt-1">
              Pick up where you left off — every uploaded activity is saved on this device.
            </p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary font-headline font-bold text-sm rounded-md hover:brightness-110 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Activity
          </button>
        </div>

        {/* Sport filter chips */}
        <div className="flex flex-wrap gap-2 mb-8">
          {SPORT_FILTERS.map((f) => {
            const active = filter === f.id
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-headline font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface ring-1 ring-white/5'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>

        {records === null ? (
          <div className="text-on-surface-variant text-sm">Loading…</div>
        ) : records.length === 0 ? (
          <EmptyState onUpload={() => navigate('/')} />
        ) : filtered.length === 0 ? (
          <div className="text-on-surface-variant text-sm">No activities match this filter.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((rec) => (
              <ActivityCard
                key={rec.id}
                rec={rec}
                onOpen={handleOpen}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function EmptyState({ onUpload }: { onUpload: () => void }) {
  return (
    <div className="text-center py-24">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-surface-container-low mb-4">
        <span className="material-symbols-outlined text-on-surface-variant text-3xl">route</span>
      </div>
      <h2 className="font-headline text-xl font-bold text-on-surface mb-2">No activities yet</h2>
      <p className="text-on-surface-variant text-sm mb-6 max-w-md mx-auto">
        Upload a GPX, FIT, or TCX file and it will land here automatically — even after you close the tab.
      </p>
      <button
        onClick={onUpload}
        className="px-5 py-2 bg-primary text-on-primary font-headline font-bold text-sm rounded-md hover:brightness-110 transition-all"
      >
        Upload your first activity
      </button>
    </div>
  )
}
