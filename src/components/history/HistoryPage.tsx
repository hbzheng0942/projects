import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../layout/TopNav'
import { CardCard } from './CardCard'
import { SignInModal } from '../account/SignInModal'
import { useAuth } from '../../lib/auth/AuthProvider'
import { listCardsForUser, type CardRow } from '../../lib/cloud/cards'
import { useStore } from '../../store'
import { loadFavoriteCardIds, saveFavoriteCardIds } from '../../lib/historyFavorites'

export function HistoryPage() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const activity = useStore((s) => s.activity)
  const [signInOpen, setSignInOpen] = useState(false)
  const [cards, setCards] = useState<CardRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [favoriteCardIds, setFavoriteCardIds] = useState<string[]>([])
  const [quickFilter, setQuickFilter] = useState<'all' | 'starred'>('all')

  const refresh = useCallback(() => {
    if (!user) return
    listCardsForUser(user.id)
      .then((data) => setCards(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load history'))
  }, [user])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    listCardsForUser(user.id)
      .then((data) => {
        if (!cancelled) setCards(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load history')
      })
    return () => {
      cancelled = true
    }
  }, [user])

  useEffect(() => {
    if (!user) {
      setFavoriteCardIds([])
      return
    }
    setFavoriteCardIds(loadFavoriteCardIds(user.id))
  }, [user])

  function handleToggleFavorite(cardId: string) {
    if (!user) return
    setFavoriteCardIds((prev) => {
      const has = prev.includes(cardId)
      const next = has ? prev.filter((id) => id !== cardId) : [...prev, cardId]
      saveFavoriteCardIds(user.id, next)
      return next
    })
  }

  const favoriteSet = new Set(favoriteCardIds)
  const visibleCards = (cards ?? []).filter((c) =>
    quickFilter === 'starred' ? favoriteSet.has(c.id) : true,
  )
  const orderedCards = [...visibleCards].sort((a, b) => {
    const af = favoriteSet.has(a.id) ? 1 : 0
    const bf = favoriteSet.has(b.id) ? 1 : 0
    if (af !== bf) return bf - af
    return Date.parse(b.updated_at) - Date.parse(a.updated_at)
  })

  function handleBack() {
    if (window.history.length > 1) navigate(-1)
    else navigate(activity ? '/editor' : '/')
  }

  return (
    <div className="min-h-screen overflow-y-auto">
      <TopNav />
      <main className="max-w-4xl mx-auto px-6 py-10">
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

        {user && cards && cards.length > 0 && (
          <div className="mb-5 flex items-center gap-2">
            <button
              onClick={() => setQuickFilter('all')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-headline font-bold transition-colors ${
                quickFilter === 'all'
                  ? 'bg-primary/20 text-primary border border-primary/35'
                  : 'bg-surface-container border border-white/10 text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All ({cards.length})
            </button>
            <button
              onClick={() => setQuickFilter('starred')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-headline font-bold transition-colors flex items-center gap-1 ${
                quickFilter === 'starred'
                  ? 'bg-warning/20 text-warning border border-warning/35'
                  : 'bg-surface-container border border-white/10 text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]">star</span>
              Starred ({cards.filter((c) => favoriteSet.has(c.id)).length})
            </button>
          </div>
        )}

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
        ) : cards === null ? (
          <div className="text-on-surface-variant">Loading your trails…</div>
        ) : cards.length === 0 ? (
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
        ) : orderedCards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <span className="material-symbols-outlined text-[48px] text-on-surface-variant mb-3">
              star
            </span>
            <h2 className="font-headline text-lg font-bold text-on-surface mb-1">
              No starred cards yet
            </h2>
            <p className="text-on-surface-variant text-sm">
              Click the star on any card to pin it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {orderedCards.map((card) => (
              <CardCard
                key={card.id}
                row={card}
                userId={user.id}
                isFavorite={favoriteSet.has(card.id)}
                onToggleFavorite={handleToggleFavorite}
                onChange={refresh}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
