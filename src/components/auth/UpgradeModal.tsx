import { useMemo, useState } from 'react'
import { useStore } from '../../store'
import { useAuth } from '../../lib/auth/AuthProvider'
import { usePermissions } from '../../hooks/usePermissions'
import { createCheckoutSession, type BillingCycle } from '../../lib/billing'
import { claimInviteCode } from '../../lib/invite'

const FEATURE_COPY: Record<string, { title: string; body: string }> = {
  allowedMapStyles: {
    title: 'Unlock premium map styles',
    body: 'Use the full style library with editorial and neon packs available only on Pro.',
  },
  allowedPresets: {
    title: 'Unlock premium layouts',
    body: 'Get more preset compositions and pro-only layout directions for social and print use.',
  },
  canToggleMapLabels: {
    title: 'Map label controls',
    body: 'Control label density for cleaner minimalist cards and denser navigation looks.',
  },
  canUseAdvancedMode: {
    title: 'Advanced edit mode',
    body: 'Enable precision slot drag/resize with denser composition control.',
  },
  canCustomizeFontSize: {
    title: 'Typography control',
    body: 'Tune hero, secondary, and tertiary font scales independently.',
  },
  maxResolution: {
    title: 'Higher export quality',
    body: 'Export 3x assets for retina/social print needs.',
  },
  allowedFormats: {
    title: 'More export formats',
    body: 'Export PNG + JPG + WebP for better size/quality tradeoffs.',
  },
  canRemoveWatermark: {
    title: 'Watermark removal',
    body: 'Turn off watermark for polished client and portfolio output.',
  },
  multiActivityFileLimit: {
    title: 'Multi mode capacity boost',
    body: 'Upgrade from 10 to 100 tracks in Multi mode projects.',
  },
}

const PLAN_OPTIONS: Array<{ cycle: BillingCycle; label: string; price: string; hint: string }> = [
  { cycle: 'monthly', label: 'Monthly', price: 'RMB 5', hint: 'Flexible billing' },
  { cycle: 'annual', label: 'Annual', price: 'RMB 29', hint: 'Best for frequent creators' },
  { cycle: 'lifetime', label: 'Lifetime', price: 'RMB 99', hint: 'One-time unlock' },
]

const INVITE_EXPIRY_LABEL = '2026-05-24 23:59'

export function UpgradeModal() {
  const open = useStore((s) => s.upgradeModalOpen)
  const feature = useStore((s) => s.upgradeModalFeature)
  const setUpgradeModal = useStore((s) => s.setUpgradeModal)
  const setAuthGateOpen = useStore((s) => s.setAuthGateOpen)
  const { user, refreshProfile } = useAuth()
  const { isPro } = usePermissions()

  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual')
  const [inviteCode, setInviteCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [inviteSubmitting, setInviteSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [inviteMessage, setInviteMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const copy = useMemo(() => {
    if (!feature) return null
    return FEATURE_COPY[feature] ?? {
      title: 'Upgrade to Pro',
      body: 'Get advanced mode, higher export quality, and a wider visual system.',
    }
  }, [feature])

  if (!open) return null

  function close() {
    setUpgradeModal(false)
    setError(null)
    setInviteMessage(null)
  }

  async function handleUpgrade() {
    if (!user) {
      close()
      setAuthGateOpen(true)
      return
    }
    if (isPro) {
      close()
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const url = await createCheckoutSession({ userId: user.id, billingCycle })
      window.location.href = url
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start checkout.')
      setSubmitting(false)
    }
  }

  async function handleInviteClaim() {
    if (!user) {
      close()
      setAuthGateOpen(true)
      return
    }

    const normalizedCode = inviteCode.trim()
    if (!normalizedCode) {
      setInviteMessage({ kind: 'err', text: 'Invite code is required.' })
      return
    }

    setInviteSubmitting(true)
    setInviteMessage(null)
    try {
      const result = await claimInviteCode(normalizedCode)
      if (!result.ok) {
        setInviteMessage({ kind: 'err', text: result.error || 'Unable to claim invite code.' })
        setInviteSubmitting(false)
        return
      }

      await refreshProfile()
      setInviteMessage({
        kind: 'ok',
        text: result.trial_end_at
          ? `Pro trial activated. Expires at ${new Date(result.trial_end_at).toLocaleString()}.`
          : 'Pro trial activated.',
      })
      setInviteSubmitting(false)
    } catch (err) {
      setInviteMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to claim invite code.',
      })
      setInviteSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 px-4 backdrop-blur-md"
      onClick={close}
    >
      <div
        className="w-[560px] max-w-[95vw] rounded-2xl border border-white/10 bg-surface-container-low p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            {copy?.title ?? 'Upgrade to Pro'}
          </h2>
          <button
            onClick={close}
            className="text-on-surface-variant hover:text-on-surface"
            aria-label="Close"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <p className="mb-4 text-sm text-on-surface-variant">{copy?.body}</p>

        <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-surface-container-high p-1">
          {PLAN_OPTIONS.map((option) => (
            <button
              key={option.cycle}
              onClick={() => setBillingCycle(option.cycle)}
              className={`rounded-lg px-3 py-2.5 text-left transition-colors ${
                billingCycle === option.cycle
                  ? 'bg-primary/15 text-primary ring-1 ring-primary/35'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <div className="text-[10px] font-headline font-bold uppercase tracking-wider">{option.label}</div>
              <div className="text-sm font-headline font-bold">{option.price}</div>
              <div className="text-[10px] opacity-80">{option.hint}</div>
            </button>
          ))}
        </div>

        <div className="mb-4 rounded-xl border border-white/10 bg-surface-container-high/60 p-3 text-[11px]">
          <div className="mb-2 font-headline font-bold text-on-surface">Free vs Pro</div>
          <div className="grid grid-cols-[1fr_auto_auto] gap-y-1.5 text-on-surface-variant">
            <div>Advanced editing mode</div>
            <div className="px-2">-</div>
            <div className="px-2 text-primary">Yes</div>
            <div>Multi mode trail capacity</div>
            <div className="px-2">10</div>
            <div className="px-2 text-primary">100</div>
            <div>Map styles & layout packs</div>
            <div className="px-2">Basic</div>
            <div className="px-2 text-primary">Expanded</div>
            <div>Watermark</div>
            <div className="px-2">On</div>
            <div className="px-2 text-primary">Removable</div>
            <div>Export quality</div>
            <div className="px-2">1x PNG</div>
            <div className="px-2 text-primary">Up to 3x PNG/JPG/WebP</div>
            <div>History storage</div>
            <div className="px-2">5 docs</div>
            <div className="px-2 text-primary">50 docs</div>
          </div>
        </div>

        <button
          onClick={handleUpgrade}
          disabled={submitting}
          className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-headline font-bold text-on-primary hover:brightness-110 disabled:opacity-50"
        >
          {submitting ? 'Redirecting…' : 'Pay with Z-pay'}
        </button>

        <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-3">
          <div className="mb-1 text-[11px] font-headline font-bold uppercase tracking-wider text-primary">
            Invite Trial (7 days)
          </div>
          <p className="mb-2 text-[11px] text-on-surface-variant">
            Valid code window ends on {INVITE_EXPIRY_LABEL}. Claims inside this window receive full 7*24h Pro access.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="Enter invite code"
              className="flex-1 rounded-lg border border-white/15 bg-surface-container-highest px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
            />
            <button
              onClick={handleInviteClaim}
              disabled={inviteSubmitting}
              className="rounded-lg border border-primary/35 bg-primary/15 px-3 py-2 text-xs font-headline font-bold text-primary hover:brightness-110 disabled:opacity-50"
            >
              {inviteSubmitting ? 'Claiming…' : 'Claim'}
            </button>
          </div>
          {inviteMessage && (
            <p className={`mt-2 text-[11px] ${inviteMessage.kind === 'ok' ? 'text-primary' : 'text-red-400'}`}>
              {inviteMessage.text}
            </p>
          )}
        </div>

        {error && <p className="mt-3 text-[11px] text-red-400">{error}</p>}
      </div>
    </div>
  )
}
