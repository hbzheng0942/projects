import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../layout/TopNav'
import { ActivityCard } from './ActivityCard'
import { SignInModal } from '../account/SignInModal'
import { useAuth } from '../../lib/auth/AuthProvider'
import { listActivitiesForUser, type ActivityRow } from '../../lib/cloud/activities'
import { listLatestCardsForUser, type CardRow } from '../../lib/cloud/cards'
import { useStore } from '../../store'

export function HistoryPage() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const activity = useStore((s) => s.activity)
  const [signInOpen, setSignInOpen] = useState(false)
  const [rows, setRows] = useState<ActivityRow[] | null>(null)
  const [cardMap, setCardMap] = useState<Record<string, CardRow>>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    let cancelled = false
    Promise.all([
      listActivitiesForUser(user.id),
      listLatestCardsForUser(user.id),
    ])
      .then(([activities, cards]) => {
        if (!cancelled) {
          setRows(activities)
          setCardMap(cards)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load history')
      })
    return () => {
      cancelled = true
    }
  }, [user])

  function handleBack() {
    // Prefer browser-back when there is somewhere to go; otherwise fall back to
    // landing (or the active editor session, if one exists).
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate(activity ? '/editor' : '/')
    }
  }

  return (
    <div className="min-h-screen overflow-y-auto">
      <TopNav />
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-colors"
              title="Back"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              <span className="font-headline text-[12px] font-bold">Back</span>
            </button>
            <h1 className="font-headline text-2xl font-bold text-on-surface">History</h1>
          </div>
          {activity && (
            <button
              onClick={() => navigate('/editor')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-primary hover:bg-primary/10 transition-colors font-headline text-[12px] font-bold"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span>
              Resume current
            </button>
          )}
        </div>

        {authLoading ? (
          <div className="text-on-surface-variant">Loading…</div>
        ) : !user ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <span className="material-symbols-outlined text-[64px] text-on-surface-variant mb-4">
              history
            </span>
            <h2 className="font-headline text-xl font-bold text-on-surface mb-2">
              Sign in to see your saved trails
            </h2>
            <p className="text-on-surface-variant text-sm mb-6 max-w-md">
              History is tied to your account. Drafts and exported cards are saved here so you can continue designing or re-download from any device.
            </p>
            <button
              onClick={() => setSignInOpen(true)}
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-headline text-sm font-bold hover:brightness-110 transition-all"
            >
              Sign in
            </button>
            <SignInModal open={signInOpen} onClose={() => setSignInOpen(false)} />
          </div>
        ) : error ? (
          <div className="text-red-400 text-sm">{error}</div>
        ) : rows === null ? (
          <div className="text-on-surface-variant">Loading your trails…</div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <span className="material-symbols-outlined text-[64px] text-on-surface-variant mb-4">
              route
            </span>
            <h2 className="font-headline text-xl font-bold text-on-surface mb-2">
              No saved trails yet
            </h2>
            <p className="text-on-surface-variant text-sm mb-6 max-w-md">
              Upload an activity, design your card, and click Save or Export. Your cards appear here.
            </p>
            <button
              onClick={() => navigate('/')}
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-headline text-sm font-bold hover:brightness-110 transition-all"
            >
              Upload a trail
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {rows.map((row) => (
              <ActivityCard key={row.id} row={row} card={cardMap[row.id] ?? null} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
