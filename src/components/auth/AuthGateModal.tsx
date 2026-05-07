import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../../store'
import { useAuth } from '../../lib/auth/AuthProvider'

type View = 'sign-in' | 'sign-up' | 'magic' | 'verify'
const MIN_PASSWORD_LENGTH = 6
const MIN_OTP_LENGTH = 6
const MAX_OTP_LENGTH = 10

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-lg px-3 py-2 text-[11px] font-headline font-bold uppercase tracking-wider transition-colors ${
        active
          ? 'bg-primary text-on-primary'
          : 'text-on-surface-variant hover:text-on-surface hover:bg-white/5'
      }`}
    >
      {children}
    </button>
  )
}

export function AuthGateModal() {
  const open = useStore((s) => s.authGateOpen)
  const setAuthGateOpen = useStore((s) => s.setAuthGateOpen)
  const {
    user,
    signInWithGoogle,
    signInWithApple,
    signInWithEmail,
    signUpWithEmail,
    signInWithMagicLink,
    verifyEmailOtp,
    resendSignUpVerification,
  } = useAuth()

  const [view, setView] = useState<View>('sign-in')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [siEmail, setSiEmail] = useState('')
  const [siPassword, setSiPassword] = useState('')
  const [showSignInPassword, setShowSignInPassword] = useState(false)

  const [suName, setSuName] = useState('')
  const [suEmail, setSuEmail] = useState('')
  const [suPassword, setSuPassword] = useState('')
  const [suConfirmPassword, setSuConfirmPassword] = useState('')
  const [showSignUpPassword, setShowSignUpPassword] = useState(false)
  const [showSignUpConfirmPassword, setShowSignUpConfirmPassword] = useState(false)
  const [suInviteCode, setSuInviteCode] = useState('')
  const [verifyEmail, setVerifyEmail] = useState('')
  const [verifyCode, setVerifyCode] = useState('')

  const [magicEmail, setMagicEmail] = useState('')

  const canSignIn = useMemo(() => siEmail.trim() && siPassword, [siEmail, siPassword])
  const isPasswordLongEnough = suPassword.length >= MIN_PASSWORD_LENGTH
  const canSignUp = useMemo(
    () =>
      suName.trim() &&
      suEmail.trim() &&
      suPassword &&
      suConfirmPassword &&
      suPassword.length >= MIN_PASSWORD_LENGTH &&
      suPassword === suConfirmPassword,
    [suName, suEmail, suPassword, suConfirmPassword],
  )
  const canVerify = useMemo(
    () => verifyEmail.trim() && new RegExp(`^\\d{${MIN_OTP_LENGTH},${MAX_OTP_LENGTH}}$`).test(verifyCode.trim()),
    [verifyEmail, verifyCode],
  )

  useEffect(() => {
    if (!open || !user) return
    setAuthGateOpen(false)
    setError(null)
    setSuccess(null)
  }, [open, user, setAuthGateOpen])

  if (!open) return null

  function close() {
    setAuthGateOpen(false)
    setView('sign-in')
    setError(null)
    setSuccess(null)
    setVerifyCode('')
    setShowSignInPassword(false)
    setShowSignUpPassword(false)
    setShowSignUpConfirmPassword(false)
  }

  async function handleGoogle() {
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleApple() {
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    try {
      await signInWithApple()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Apple sign in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    if (!canSignIn) return
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    try {
      await signInWithEmail(siEmail.trim(), siPassword)
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    if (!canSignUp) return
    if (suPassword !== suConfirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    try {
      await signUpWithEmail(suEmail.trim(), suPassword, suName.trim(), suInviteCode.trim())
      setVerifyEmail(suEmail.trim())
      setMagicEmail(suEmail.trim())
      setVerifyCode('')
      setView('verify')
      setSuccess('Account created. Enter the verification code from email or open the magic link.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleMagic(e: React.FormEvent) {
    e.preventDefault()
    if (!magicEmail.trim()) return
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    const { error: magicError } = await signInWithMagicLink(magicEmail.trim())
    setSubmitting(false)
    if (magicError) setError(magicError)
    else setSuccess('Magic link sent. Check your inbox.')
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    if (!canVerify) return
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    try {
      await verifyEmailOtp(verifyEmail.trim(), verifyCode.trim())
      setSuccess('Email verified. You are now signed in.')
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResendSignUpVerification() {
    if (!verifyEmail.trim()) return
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    const { error: resendError } = await resendSignUpVerification(verifyEmail.trim())
    setSubmitting(false)
    if (resendError) setError(resendError)
    else setSuccess('Verification email resent.')
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-md px-4"
      onClick={close}
    >
      <div
        className="w-[420px] max-w-[94vw] rounded-2xl border border-white/10 bg-surface-container-low p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">Welcome to TrailSnap</h2>
          <button
            onClick={close}
            className="text-on-surface-variant hover:text-on-surface"
            aria-label="Close"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {view !== 'magic' && view !== 'verify' && (
          <div className="mb-4 flex items-center gap-1 rounded-xl bg-surface-container-high p-1">
            <TabButton active={view === 'sign-in'} onClick={() => setView('sign-in')}>
              Sign In
            </TabButton>
            <TabButton active={view === 'sign-up'} onClick={() => setView('sign-up')}>
              Sign Up
            </TabButton>
          </div>
        )}

        <button
          onClick={handleGoogle}
          disabled={submitting}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-headline font-bold text-black hover:brightness-95 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">login</span>
          Continue with Google
        </button>

        <button
          onClick={handleApple}
          disabled={submitting}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-black px-4 py-2.5 text-sm font-headline font-bold text-white hover:brightness-110 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">phone_iphone</span>
          Continue with Apple
        </button>

        <div className="my-4 flex items-center gap-2">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] uppercase tracking-widest text-on-surface-variant">or</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {view === 'sign-in' && (
          <form onSubmit={handleSignIn} className="space-y-3">
            <input
              type="email"
              value={siEmail}
              onChange={(e) => setSiEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              required
            />
            <div className="relative">
              <input
                type={showSignInPassword ? 'text' : 'password'}
                value={siPassword}
                onChange={(e) => setSiPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2.5 pr-10 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowSignInPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                aria-label={showSignInPassword ? 'Hide password' : 'Show password'}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showSignInPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            <button
              type="submit"
              disabled={submitting || !canSignIn}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-headline font-bold text-on-primary hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setView('magic')}
              className="w-full text-[11px] text-primary hover:underline"
            >
              Use Magic Link instead
            </button>
          </form>
        )}

        {view === 'sign-up' && (
          <form onSubmit={handleSignUp} className="space-y-3">
            <input
              type="text"
              value={suName}
              onChange={(e) => setSuName(e.target.value)}
              placeholder="Display name"
              className="w-full rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              required
            />
            <input
              type="email"
              value={suEmail}
              onChange={(e) => setSuEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              required
            />
            <div className="relative">
              <input
                type={showSignUpPassword ? 'text' : 'password'}
                value={suPassword}
                onChange={(e) => setSuPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2.5 pr-10 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowSignUpPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                aria-label={showSignUpPassword ? 'Hide password' : 'Show password'}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showSignUpPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            <p className={`-mt-1 text-[10px] ${isPasswordLongEnough ? 'text-on-surface-variant' : 'text-red-400'}`}>
              Password must be at least {MIN_PASSWORD_LENGTH} characters.
            </p>
            <div className="relative">
              <input
                type={showSignUpConfirmPassword ? 'text' : 'password'}
                value={suConfirmPassword}
                onChange={(e) => setSuConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="w-full rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2.5 pr-10 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowSignUpConfirmPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                aria-label={showSignUpConfirmPassword ? 'Hide password' : 'Show password'}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showSignUpConfirmPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            <div className="space-y-1.5">
              <input
                type="text"
                value={suInviteCode}
                onChange={(e) => setSuInviteCode(e.target.value.toUpperCase())}
                placeholder="Invite code (optional)"
                className="w-full rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              />
              <p className="text-[10px] text-on-surface-variant">
                Invite code grants 7-day Pro trial. Claim window ends on 2026-05-24 23:59.
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting || !canSignUp}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-headline font-bold text-on-primary hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? 'Creating account…' : 'Create Account'}
            </button>
          </form>
        )}

        {view === 'verify' && (
          <form onSubmit={handleVerify} className="space-y-3">
            <div className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-[11px] text-primary">
              We sent a verification email to {verifyEmail}.
            </div>
            <input
              type="text"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, MAX_OTP_LENGTH))}
              placeholder="Verification code"
              className="w-full rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
            <button
              type="submit"
              disabled={submitting || !canVerify}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-headline font-bold text-on-primary hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? 'Verifying…' : 'Verify & Sign In'}
            </button>
            <button
              type="button"
              onClick={handleResendSignUpVerification}
              disabled={submitting || !verifyEmail.trim()}
              className="w-full rounded-lg border border-white/15 px-4 py-2.5 text-sm font-headline font-bold text-on-surface hover:bg-white/5 disabled:opacity-50"
            >
              Resend verification email
            </button>
            <button
              type="button"
              onClick={() => {
                setMagicEmail(verifyEmail)
                setView('magic')
              }}
              className="w-full text-[11px] text-primary hover:underline"
            >
              Use Magic Link instead
            </button>
          </form>
        )}

        {view === 'magic' && (
          <form onSubmit={handleMagic} className="space-y-3">
            <input
              type="email"
              value={magicEmail}
              onChange={(e) => setMagicEmail(e.target.value)}
              placeholder="Email for magic link"
              className="w-full rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              required
            />
            <button
              type="submit"
              disabled={submitting || !magicEmail.trim()}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-headline font-bold text-on-primary hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? 'Sending…' : 'Send Magic Link'}
            </button>
            <button
              type="button"
              onClick={() => setView('sign-in')}
              className="w-full text-[11px] text-primary hover:underline"
            >
              Back to password login
            </button>
          </form>
        )}

        {(error || success) && (
          <p className={`mt-3 text-[11px] ${error ? 'text-red-400' : 'text-primary'}`}>
            {error ?? success}
          </p>
        )}
      </div>
    </div>
  )
}
