import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, SUPABASE_AUTH_STORAGE_KEY } from '../supabase'

export interface Profile {
  id: string
  display_name: string | null
  avatar_url: string | null
  tier: 'free' | 'pro'
  subscription_status: string | null
  subscription_end_at: string | null
  subscription_plan: 'free' | 'monthly' | 'annual' | 'lifetime' | 'invite_trial' | null
  invite_trial_code: string | null
  invite_trial_used_at: string | null
}

interface AuthContextValue {
  user: User | null
  profile: Profile | null
  loading: boolean
  signInWithGoogle: () => Promise<void>
  signInWithApple: () => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (
    email: string,
    password: string,
    displayName: string,
    inviteCode?: string,
  ) => Promise<void>
  signInWithMagicLink: (email: string) => Promise<{ error: string | null }>
  verifyEmailOtp: (email: string, token: string) => Promise<void>
  resendSignUpVerification: (email: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const userId = session?.user?.id ?? null

  async function syncMembershipState() {
    try {
      await supabase.rpc('refresh_my_membership')
    } catch {
      // noop: app still works from currently persisted profile state.
    }
  }

  async function fetchProfile(user: User | null) {
    if (!user) {
      setProfile(null)
      return
    }
    await syncMembershipState()
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, display_name, avatar_url, tier, subscription_status, subscription_end_at, subscription_plan, invite_trial_code, invite_trial_used_at',
      )
      .eq('id', user.id)
      .single()
    if (error) {
      console.warn('[trailsnap] failed to fetch profile:', error.message)
      setProfile(null)
      return
    }
    setProfile(data as Profile)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session?.user) {
        setLoading(false)
        return
      }
      fetchProfile(data.session.user).finally(() => setLoading(false))
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setLoading(false)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let cancelled = false
    async function syncProfile() {
      if (!userId) {
        setProfile(null)
        return
      }
      try {
        await syncMembershipState()
        const { data, error } = await supabase
          .from('profiles')
          .select(
            'id, display_name, avatar_url, tier, subscription_status, subscription_end_at, subscription_plan, invite_trial_code, invite_trial_used_at',
          )
          .eq('id', userId)
          .single()
        if (cancelled) return
        if (error) {
          console.warn('[trailsnap] failed to fetch profile:', error.message)
          setProfile(null)
          return
        }
        setProfile(data as Profile)
      } catch {
        if (!cancelled) setProfile(null)
      }
    }
    void syncProfile()
    return () => {
      cancelled = true
    }
  }, [userId])

  function clearLocalAuthState() {
    setSession(null)
    setProfile(null)
    if (typeof window === 'undefined') return
    if (!SUPABASE_AUTH_STORAGE_KEY) return
    window.localStorage.removeItem(SUPABASE_AUTH_STORAGE_KEY)
    window.localStorage.removeItem(`${SUPABASE_AUTH_STORAGE_KEY}-code-verifier`)
    window.localStorage.removeItem(`${SUPABASE_AUTH_STORAGE_KEY}-user`)
    window.sessionStorage.removeItem(SUPABASE_AUTH_STORAGE_KEY)
    window.sessionStorage.removeItem(`${SUPABASE_AUTH_STORAGE_KEY}-code-verifier`)
    window.sessionStorage.removeItem(`${SUPABASE_AUTH_STORAGE_KEY}-user`)
  }

  const value: AuthContextValue = {
    user: session?.user ?? null,
    profile,
    loading,
    signInWithGoogle: async () => {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
      if (error) throw new Error(error.message)
    },
    signInWithApple: async () => {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: { redirectTo: window.location.origin },
      })
      if (error) throw new Error(error.message)
    },
    signInWithEmail: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message)
    },
    signUpWithEmail: async (email, password, displayName, inviteCode) => {
      const normalizedInviteCode = inviteCode?.trim()
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: displayName,
            name: displayName,
            invite_code: normalizedInviteCode || undefined,
          },
        },
      })
      if (error) throw new Error(error.message)
    },
    signInWithMagicLink: async (email) => {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: window.location.origin },
      })
      return { error: error?.message ?? null }
    },
    verifyEmailOtp: async (email, token) => {
      const normalizedToken = token.trim()
      const signupAttempt = await supabase.auth.verifyOtp({
        email,
        token: normalizedToken,
        type: 'signup',
      })
      if (!signupAttempt.error) return
      const emailAttempt = await supabase.auth.verifyOtp({
        email,
        token: normalizedToken,
        type: 'email',
      })
      if (emailAttempt.error) throw new Error(emailAttempt.error.message)
    },
    resendSignUpVerification: async (email) => {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: window.location.origin },
      })
      return { error: error?.message ?? null }
    },
    signOut: async () => {
      console.log('[trailsnap] signOut start')
      const globalSignOut = await supabase.auth.signOut({ scope: 'global' })
      if (globalSignOut.error) {
        console.warn('[trailsnap] global sign out error:', globalSignOut.error.message)
      }

      const localSignOut = await supabase.auth.signOut({ scope: 'local' })
      clearLocalAuthState()
      if (localSignOut.error) {
        console.warn('[trailsnap] local sign out error:', localSignOut.error.message)
      }
      console.log('[trailsnap] signOut end')
    },
    refreshProfile: async () => {
      await fetchProfile(session?.user ?? null)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
