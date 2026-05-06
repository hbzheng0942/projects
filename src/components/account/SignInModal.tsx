import { useState } from 'react'
import { useAuth } from '../../lib/auth/AuthProvider'

interface Props {
  open: boolean
  onClose: () => void
}

export function SignInModal({ open, onClose }: Props) {
  const { signInWithMagicLink, signInWithGoogle, signInWithApple } = useAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  if (!open) return null

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault()
    if (!email) return
    setSubmitting(true)
    setMessage(null)
    const { error } = await signInWithMagicLink(email.trim())
    setSubmitting(false)
    setMessage(
      error
        ? { kind: 'err', text: error }
        : { kind: 'ok', text: 'Check your inbox for a magic link.' },
    )
  }

  async function handleGoogle() {
    setSubmitting(true)
    setMessage(null)
    try {
      await signInWithGoogle()
      setSubmitting(false)
      return
    } catch (err) {
      setSubmitting(false)
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Google sign-in failed.' })
      return
    }
  }

  async function handleApple() {
    setSubmitting(true)
    setMessage(null)
    try {
      await signInWithApple()
      setSubmitting(false)
      return
    } catch (err) {
      setSubmitting(false)
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Apple sign-in failed.' })
      return
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[400px] max-w-[92vw] rounded-2xl bg-surface-container p-6 border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-headline text-lg font-bold text-on-surface">Sign in</h2>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface"
            aria-label="Close"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <p className="text-[12px] text-on-surface-variant mb-5">
          Sign in to save your trails and revisit your designs anytime.
        </p>

        <button
          onClick={handleGoogle}
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white text-black font-headline text-sm font-bold hover:brightness-95 transition-all disabled:opacity-50 mb-3"
        >
          <span className="material-symbols-outlined text-[18px]">login</span>
          Continue with Google
        </button>

        <button
          onClick={handleApple}
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-black text-white font-headline text-sm font-bold border border-white/20 hover:brightness-110 transition-all disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">phone_iphone</span>
          Continue with Apple
        </button>

        <div className="flex items-center gap-2 my-4">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-[10px] text-on-surface-variant uppercase tracking-widest">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3">
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg bg-surface-container-highest text-on-surface placeholder:text-on-surface-variant text-sm border border-white/5 focus:outline-none focus:border-primary"
            required
          />
          <button
            type="submit"
            disabled={submitting || !email}
            className="w-full px-4 py-2.5 rounded-lg bg-primary text-on-primary font-headline text-sm font-bold hover:brightness-110 transition-all disabled:opacity-50"
          >
            {submitting ? 'Sending…' : 'Email me a magic link'}
          </button>
        </form>

        {message && (
          <p
            className={`mt-4 text-[12px] ${
              message.kind === 'ok' ? 'text-primary' : 'text-red-400'
            }`}
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
  )
}
