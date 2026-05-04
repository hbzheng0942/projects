import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../layout/TopNav'
import { useAuth } from '../../lib/auth/AuthProvider'
import { supabase } from '../../lib/supabase'

function extractRelayQuery(search: string): string | null {
  if (!search) return null
  if (search.includes('out_trade_no=') && search.includes('sign=')) return search

  // Backward compatibility: old return_url used ?billing=success, and Z-pay appended another '?'.
  const marker = '?pid='
  const idx = search.indexOf(marker)
  if (idx >= 0) {
    return `?${search.slice(idx + 1)}`
  }
  return null
}

function getBaseUrl(): string | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  return url ?? null
}

export function BillingReturnPage() {
  const navigate = useNavigate()
  const { user, refreshProfile } = useAuth()
  const [status, setStatus] = useState<'syncing' | 'ok' | 'failed'>('syncing')
  const [message, setMessage] = useState('Processing payment result…')

  const query = useMemo(() => extractRelayQuery(window.location.search), [])

  useEffect(() => {
    let cancelled = false

    async function run() {
      const baseUrl = getBaseUrl()
      if (!baseUrl || !query) {
        setStatus('failed')
        setMessage('Missing payment parameters. Check order status in Billing page.')
        return
      }

      try {
        const resp = await fetch(`${baseUrl}/functions/v1/zpay-webhook${query}`, {
          method: 'GET',
        })
        const text = (await resp.text()).trim()

        if (cancelled) return

        if (resp.ok && text === 'success') {
          setStatus('ok')
          setMessage('Payment confirmed. Finalizing Pro status…')

          const deadline = Date.now() + 10000
          while (Date.now() < deadline) {
            await refreshProfile()
            if (user) {
              const { data } = await supabase
                .from('profiles')
                .select('tier')
                .eq('id', user.id)
                .maybeSingle()
              if (data?.tier === 'pro') {
                setMessage('Payment synced. Redirecting…')
                setTimeout(() => navigate('/'), 400)
                return
              }
            }
            await new Promise((resolve) => setTimeout(resolve, 300))
          }

          setMessage('Payment synced. Open Billing page to verify current status.')
          return
        }

        setStatus('failed')
        setMessage(text || 'Payment callback failed. Open Billing page and refresh status.')
      } catch (err) {
        if (!cancelled) {
          setStatus('failed')
          setMessage(err instanceof Error ? err.message : 'Payment sync request failed.')
        }
      }
    }

    void run()

    return () => {
      cancelled = true
    }
  }, [navigate, query, refreshProfile, user])

  return (
    <div className="min-h-screen overflow-y-auto">
      <TopNav />
      <main className="max-w-xl mx-auto px-6 py-16">
        <div className="rounded-xl border border-white/10 bg-surface-container p-6">
          <h1 className="font-headline text-xl font-bold text-on-surface mb-3">Payment Result</h1>
          <p className={`text-sm ${status === 'ok' ? 'text-primary' : status === 'failed' ? 'text-red-400' : 'text-on-surface-variant'}`}>
            {message}
          </p>
          <div className="mt-5 flex gap-2">
            <button
              onClick={() => navigate('/account/billing')}
              className="rounded-md border border-white/15 px-3 py-2 text-xs font-headline font-bold text-on-surface hover:bg-white/5"
            >
              Open Billing Page
            </button>
            <button
              onClick={() => navigate('/')}
              className="rounded-md border border-primary/35 bg-primary/15 px-3 py-2 text-xs font-headline font-bold text-primary hover:brightness-110"
            >
              Back to Home
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
