import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth/AuthProvider'
import { SignInModal } from './SignInModal'

export function AccountChip() {
  const { user, signOut, loading } = useAuth()
  const navigate = useNavigate()
  const [signInOpen, setSignInOpen] = useState(false)
  const [hovered, setHovered] = useState(false)

  if (loading) {
    return <div className="w-8 h-8 rounded-full bg-white/5 animate-pulse" />
  }

  if (!user) {
    return (
      <>
        <button
          onClick={() => setSignInOpen(true)}
          className="px-3 py-1.5 rounded-full bg-surface-container-highest hover:bg-white/10 text-on-surface font-headline text-[11px] font-bold transition-all"
        >
          Sign in
        </button>
        <SignInModal open={signInOpen} onClose={() => setSignInOpen(false)} />
      </>
    )
  }

  const initial = (user.user_metadata?.name || user.email || '?').charAt(0).toUpperCase()
  const avatarUrl = user.user_metadata?.avatar_url as string | undefined

  return (
    <div
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-primary/50 transition-all"
        title={user.email ?? 'Account'}
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <span className="font-headline text-sm font-bold text-primary">{initial}</span>
        )}
      </button>

      {hovered && (
        <div className="absolute right-0 top-full pt-2 z-50">
          <div className="w-56 rounded-xl bg-surface-container border border-white/10 shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/5">
              <div className="text-[11px] text-on-surface-variant">Signed in as</div>
              <div className="text-sm text-on-surface truncate">{user.email}</div>
            </div>
            <button
              onClick={() => navigate('/history')}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-sm text-on-surface hover:bg-white/5 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                history
              </span>
              History
            </button>
            <button
              onClick={async () => {
                try {
                  await signOut()
                } catch (err) {
                  const msg = err instanceof Error ? err.message : 'Sign out failed.'
                  window.alert(msg)
                }
              }}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-sm text-on-surface-variant hover:bg-white/5 hover:text-on-surface transition-colors border-t border-white/5"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
