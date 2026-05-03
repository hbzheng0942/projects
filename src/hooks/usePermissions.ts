import { useMemo } from 'react'
import { useAuth } from '../lib/auth/AuthProvider'
import { TIER_PERMISSIONS, isLocked, type Tier, type TierPermissions } from '../lib/permissions'

export function usePermissions() {
  const { user, profile } = useAuth()

  const tier: Tier = useMemo(() => {
    if (!user) return 'anonymous'
    if (profile?.tier !== 'pro') return 'free'

    if (profile.subscription_plan === 'lifetime') return 'pro'
    if (!profile.subscription_end_at) return 'free'
    return new Date(profile.subscription_end_at) > new Date() ? 'pro' : 'free'
  }, [user, profile])

  const permissions = useMemo(() => TIER_PERMISSIONS[tier], [tier])

  return {
    tier,
    permissions,
    isLocked: <K extends keyof TierPermissions>(feature: K, value?: unknown) =>
      isLocked(tier, feature, value),
    isPro: tier === 'pro',
    isLoggedIn: tier !== 'anonymous',
  }
}
