import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../layout/TopNav'
import { useAuth } from '../../lib/auth/AuthProvider'
import { supabase } from '../../lib/supabase'

interface BillingOrderRow {
  out_trade_no: string
  amount: number
  currency: string
  plan_cycle: 'monthly' | 'annual' | 'lifetime'
  status: 'pending' | 'paid' | 'failed' | 'refunded'
  created_at: string
  paid_at: string | null
}

function planLabel(plan: string | null | undefined): string {
  switch (plan) {
    case 'monthly':
      return 'Monthly Pro'
    case 'annual':
      return 'Annual Pro'
    case 'lifetime':
      return 'Lifetime Pro'
    case 'invite_trial':
      return 'Invite Trial Pro'
    default:
      return 'Free'
  }
}

function statusClass(status: BillingOrderRow['status']): string {
  if (status === 'paid') return 'text-primary border-primary/35 bg-primary/10'
  if (status === 'pending') return 'text-amber-300 border-amber-400/35 bg-amber-500/10'
  if (status === 'refunded') return 'text-sky-300 border-sky-400/35 bg-sky-500/10'
  return 'text-red-300 border-red-400/35 bg-red-500/10'
}

export function BillingPage() {
  const navigate = useNavigate()
  const { user, profile, loading: authLoading, refreshProfile } = useAuth()
  const [orders, setOrders] = useState<BillingOrderRow[]>([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isPro = profile?.tier === 'pro'
  const expiry = profile?.subscription_end_at ? new Date(profile.subscription_end_at) : null

  useEffect(() => {
    if (!user) return
    let cancelled = false
    setLoadingOrders(true)
    setError(null)

    async function loadOrders() {
      try {
        const { data, error: queryError } = await supabase
          .from('billing_orders')
          .select('out_trade_no, amount, currency, plan_cycle, status, created_at, paid_at')
          .order('created_at', { ascending: false })
          .limit(20)

        if (cancelled) return
        if (queryError) {
          setError(queryError.message)
          setOrders([])
          return
        }
        setOrders((data ?? []) as BillingOrderRow[])
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load billing orders.')
      } finally {
        if (!cancelled) setLoadingOrders(false)
      }
    }

    void loadOrders()

    return () => {
      cancelled = true
    }
  }, [user])

  const activePlan = useMemo(() => planLabel(profile?.subscription_plan), [profile?.subscription_plan])

  if (authLoading) {
    return (
      <div className="min-h-screen overflow-y-auto">
        <TopNav />
        <main className="max-w-4xl mx-auto px-6 py-10 text-on-surface-variant">Loading…</main>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen overflow-y-auto">
        <TopNav />
        <main className="max-w-4xl mx-auto px-6 py-10">
          <div className="rounded-xl border border-white/10 bg-surface-container p-5 text-sm text-on-surface-variant">
            Sign in required.
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen overflow-y-auto">
      <TopNav />
      <main className="max-w-4xl mx-auto px-6 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-headline text-2xl font-bold text-on-surface">Manage Subscription</h1>
          <button
            onClick={() => navigate(-1)}
            className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-headline font-bold text-on-surface-variant hover:text-on-surface hover:bg-white/5"
          >
            Back
          </button>
        </div>

        <section className="rounded-xl border border-white/10 bg-surface-container p-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-on-surface-variant">Tier</div>
              <div className={`mt-1 text-lg font-headline font-bold ${isPro ? 'text-primary' : 'text-on-surface'}`}>
                {isPro ? 'Pro' : 'Free'}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-on-surface-variant">Plan</div>
              <div className="mt-1 text-lg font-headline font-bold text-on-surface">{activePlan}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-on-surface-variant">Expires At</div>
              <div className="mt-1 text-lg font-headline font-bold text-on-surface">
                {expiry ? expiry.toLocaleString() : 'No expiry'}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={async () => {
                await refreshProfile()
              }}
              className="rounded-md border border-white/15 px-3 py-2 text-xs font-headline font-bold text-on-surface hover:bg-white/5"
            >
              Refresh Status
            </button>
            {!isPro && (
              <button
                onClick={() => navigate('/')}
                className="rounded-md border border-primary/35 bg-primary/15 px-3 py-2 text-xs font-headline font-bold text-primary hover:brightness-110"
              >
                Upgrade to Pro
              </button>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-surface-container p-5">
          <div className="mb-3 text-sm font-headline font-bold text-on-surface">Recent Orders</div>
          {loadingOrders ? (
            <div className="text-sm text-on-surface-variant">Loading orders…</div>
          ) : error ? (
            <div className="text-sm text-red-400">{error}</div>
          ) : orders.length === 0 ? (
            <div className="text-sm text-on-surface-variant">No orders found.</div>
          ) : (
            <div className="space-y-2">
              {orders.map((order) => (
                <div key={order.out_trade_no} className="rounded-lg border border-white/10 bg-surface-container-high p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[12px] text-on-surface break-all">{order.out_trade_no}</div>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-headline font-bold uppercase ${statusClass(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-on-surface-variant">
                    {order.plan_cycle} · {order.currency} {Number(order.amount).toFixed(2)} · created {new Date(order.created_at).toLocaleString()}
                    {order.paid_at ? ` · paid ${new Date(order.paid_at).toLocaleString()}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
