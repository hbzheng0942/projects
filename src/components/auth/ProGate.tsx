import type { ReactNode } from 'react'
import { useStore } from '../../store'
import { usePermissions } from '../../hooks/usePermissions'
import type { TierPermissions } from '../../lib/permissions'

interface ProGateProps<K extends keyof TierPermissions> {
  feature: K
  value?: unknown
  children: ReactNode
}

export function ProGate<K extends keyof TierPermissions>({
  feature,
  value,
  children,
}: ProGateProps<K>) {
  const setAuthGateOpen = useStore((s) => s.setAuthGateOpen)
  const setUpgradeModal = useStore((s) => s.setUpgradeModal)
  const { tier, isLocked } = usePermissions()

  const locked = isLocked(feature, value)
  if (!locked) return <>{children}</>

  return (
    <div
      className="group relative cursor-pointer w-full"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (tier === 'anonymous') setAuthGateOpen(true)
        else setUpgradeModal(true, String(feature))
      }}
    >
      <div className="pointer-events-none select-none opacity-40 w-full">{children}</div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
        <span className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 font-headline text-[10px] font-bold uppercase tracking-widest text-primary backdrop-blur-sm">
          Pro
        </span>
      </div>
    </div>
  )
}
