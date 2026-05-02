import { useMemo, useState } from 'react'
import { useStore } from '../../store'
import { useAuth } from '../../lib/auth/AuthProvider'
import { usePermissions } from '../../hooks/usePermissions'
import { createCheckoutSession, type BillingCycle } from '../../lib/billing'

const FEATURE_COPY: Record<string, { title: string; body: string }> = {
  allowedMapStyles: {
    title: 'Unlock premium map styles',
    body: 'Blackprint, Copper Oxide, Coral, Cyber Lime, Icy Violet, Neon, Pistachio, Tea House, Moonlight, Decimal, and Odyssey are available on Pro.',
  },
  allowedPresets: {
    title: 'Unlock premium presets',
    body: 'The Decimal preset is available on Pro.',
  },
  canToggleMapLabels: {
    title: 'Toggle map labels',
    body: 'Hide or show map labels with one click on Pro.',
  },
  canUseAdvancedMode: {
    title: 'Use advanced layout mode',
    body: 'Drag and resize slots precisely with Pro.',
  },
  canCustomizeFontSize: {
    title: 'Customize font sizing',
    body: 'Fine tune hero/secondary/tertiary font scales on Pro.',
  },
  maxResolution: {
    title: 'Export in higher resolution',
    body: 'Pro unlocks 2x HD and 3x exports for sharper sharing.',
  },
  allowedFormats: {
    title: 'Export in more formats',
    body: 'Pro unlocks JPG and WebP export formats.',
  },
  canRemoveWatermark: {
    title: 'Remove the TrailSnap watermark',
    body: 'Pro users can turn off the embedded watermark before export.',
  },
}

export function UpgradeModal() {
  const open = useStore((s) => s.upgradeModalOpen)
  const feature = useStore((s) => s.upgradeModalFeature)
  const setUpgradeModal = useStore((s) => s.setUpgradeModal)
  const setAuthGateOpen = useStore((s) => s.setAuthGateOpen)
  const { user } = useAuth()
  const { isPro } = usePermissions()
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const copy = useMemo(() => {
    if (!feature) return null
    return FEATURE_COPY[feature] ?? {
      title: 'Upgrade to Pro',
      body: 'Get access to all advanced editing and export features.',
    }
  }, [feature])

  if (!open) return null

  function close() {
    setUpgradeModal(false)
    setError(null)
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

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 px-4 backdrop-blur-md"
      onClick={close}
    >
      <div
        className="w-[520px] max-w-[95vw] rounded-2xl border border-white/10 bg-surface-container-low p-5 shadow-2xl"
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

        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-surface-container-high p-1">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={`rounded-lg px-3 py-2 text-[11px] font-headline font-bold uppercase tracking-wider ${
              billingCycle === 'monthly'
                ? 'bg-primary/15 text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Monthly · $4.99
          </button>
          <button
            onClick={() => setBillingCycle('annual')}
            className={`rounded-lg px-3 py-2 text-[11px] font-headline font-bold uppercase tracking-wider ${
              billingCycle === 'annual'
                ? 'bg-primary/15 text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Annual · $35.99
          </button>
        </div>

        <div className="mb-5 rounded-xl border border-white/10 p-3 text-[11px]">
          <div className="mb-1 font-headline font-bold text-on-surface">Free vs Pro</div>
          <div className="text-on-surface-variant">Free: 1x PNG, limited styles, no advanced mode</div>
          <div className="text-primary">Pro: 3x export, JPG/WebP, advanced controls, premium styles</div>
        </div>

        <button
          onClick={handleUpgrade}
          disabled={submitting}
          className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-headline font-bold text-on-primary hover:brightness-110 disabled:opacity-50"
        >
          {submitting ? 'Redirecting…' : 'Upgrade to Pro'}
        </button>

        {error && <p className="mt-3 text-[11px] text-red-400">{error}</p>}
      </div>
    </div>
  )
}
