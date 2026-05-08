import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useStore } from '../../store'
import { formatDistance, formatDuration, formatElevation, formatDateTime } from '../../lib/format'
import { useAuth } from '../../lib/auth/AuthProvider'
import { useSaveDraft } from '../../hooks/useSaveDraft'
import type { EditorMode } from '../../types/canvas'
import { usePermissions } from '../../hooks/usePermissions'
import { useFileUpload } from '../../hooks/useFileUpload'

interface TopNavProps {
  showStats?: boolean
  onExport?: () => void
}

const MODE_LABELS: Record<EditorMode, { icon: string; label: string }> = {
  map: { icon: 'map', label: 'Map' },
  photo: { icon: 'image', label: 'Photo' },
}

export function TopNav({ showStats = false, onExport }: TopNavProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const activity = useStore((s) => s.activity)
  const activitySet = useStore((s) => s.activitySet)
  const setExportDrawerOpen = useStore((s) => s.setExportDrawerOpen)
  const canUndo = useStore((s) => s.canUndo)
  const canRedo = useStore((s) => s.canRedo)
  const undo = useStore((s) => s.undo)
  const redo = useStore((s) => s.redo)
  const setAuthGateOpen = useStore((s) => s.setAuthGateOpen)
  const setUpgradeModal = useStore((s) => s.setUpgradeModal)
  const editorMode = useStore((s) => s.editorMode)
  const setEditorMode = useStore((s) => s.setEditorMode)
  const { user, profile, signOut } = useAuth()
  const { isPro } = usePermissions()
  const profilePending = !!user && !profile
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const isMulti = location.pathname.startsWith('/editor/multi')
  const hasSingle = !!activity
  const hasMulti = !!activitySet && activitySet.activities.length > 0

  const { isSaving, saveSuccess, saveDraft } = useSaveDraft()
  const { handleFile } = useFileUpload({ source: 'local_upload' })

  const handleReplaceSingleFile = () => {
    if (isMulti) return
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.gpx,.fit,.tcx,.kml,.xml'
    input.multiple = false
    input.onchange = async (e) => {
      const files = Array.from((e.target as HTMLInputElement).files ?? [])
      if (files.length === 0) return
      await handleFile(files[0])
    }
    input.click()
  }

  useEffect(() => {
    function onDocumentClick(e: MouseEvent) {
      if (!menuRef.current) return
      if (menuRef.current.contains(e.target as Node)) return
      setMenuOpen(false)
    }
    if (menuOpen) document.addEventListener('click', onDocumentClick)
    return () => document.removeEventListener('click', onDocumentClick)
  }, [menuOpen])

  // Header displays single or aggregate stats based on current route
  const aggregates = activitySet?.aggregates
  const displayName = profile?.display_name || (user?.user_metadata?.name as string | undefined) || 'TrailSnap User'
  const avatarUrl = profile?.avatar_url || (user?.user_metadata?.avatar_url as string | undefined) || ''
  const initial = (displayName || user?.email || '?').charAt(0).toUpperCase()

  return (
    <nav className="h-[56px] w-full sticky top-0 z-50 bg-surface-container-low border-b border-white/5 flex justify-between items-center px-6">
      <div className="flex items-center gap-4">
        {/* Home button */}
        {showStats && (
          <button
            onClick={() => navigate('/')}
            title="Back to home"
            className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-white/5 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">home</span>
          </button>
        )}

        <button
          onClick={() => navigate('/')}
          title="Home"
          className="text-xl font-bold tracking-tighter text-primary font-headline hover:brightness-125 transition-all"
        >
          TRAILSNAP
        </button>

        {showStats && !isMulti && activity && (
          <>
            <div className="h-4 w-[1px] bg-white/10" />
            <div className="flex items-center gap-4">
              <button
                onClick={handleReplaceSingleFile}
                className="p-0 rounded-md text-on-surface-variant hover:text-primary hover:bg-white/5 transition-colors"
                title="Switch file"
              >
                <span className="material-symbols-outlined text-[18px]">file_open</span>
              </button>
              <div className="flex flex-col">
                <span className="text-sm font-medium font-headline text-on-surface leading-tight">
                  {activity.fileName}
                </span>
                {activity.summary.startTime && (
                  <span className="text-[9px] text-on-surface-variant font-headline">
                    {formatDateTime(activity.summary.startTime)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-[10px] text-on-surface-variant font-headline uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">distance</span>
                  {formatDistance(activity.summary.distance)} km
                </span>
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">schedule</span>
                  {formatDuration(activity.summary.movingTime || activity.summary.duration)}
                </span>
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">trending_up</span>
                  {formatElevation(activity.summary.elevationGain)}m
                </span>
              </div>
            </div>
          </>
        )}

        {showStats && isMulti && aggregates && (
          <>
            <div className="h-4 w-[1px] bg-white/10" />
            <div className="flex items-center gap-3 text-[10px] text-on-surface-variant font-headline uppercase tracking-wider">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">layers</span>
                {aggregates.activityCount} activities
              </span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">distance</span>
                {formatDistance(aggregates.totalDistance * 1000)} km
              </span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
                {formatElevation(aggregates.totalElevGain)}m
              </span>
            </div>
          </>
        )}
      </div>

      {/* Center: Single / Multi switcher */}
      {showStats && (
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-surface-container-highest rounded-lg p-0.5">
          <button
            onClick={() => hasSingle && isMulti && navigate('/editor')}
            disabled={!hasSingle}
            title={hasSingle ? 'Single activity' : 'Upload a single activity from home to enable'}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-headline font-bold transition-all ${
              !isMulti
                ? 'bg-primary/15 text-primary'
                : 'text-on-surface-variant hover:text-on-surface disabled:opacity-40 disabled:cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">route</span>
            Single
          </button>
          <button
            onClick={() => hasMulti && navigate('/editor/multi')}
            disabled={!hasMulti}
            title={hasMulti ? 'Multi-activity' : 'Upload multiple activities from home to enable'}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-headline font-bold transition-all ${
              isMulti
                ? 'bg-primary/15 text-primary'
                : 'text-on-surface-variant hover:text-on-surface disabled:opacity-40 disabled:cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">grid_view</span>
            Multi
          </button>
        </div>
      )}

      <div className="flex items-center gap-4">
        {/* Map / Photo switcher */}
        {showStats && (
          <div className="flex items-center gap-0.5 bg-surface-container-highest rounded-lg p-0.5">
            {(['map', 'photo'] as EditorMode[]).map((mode) => {
              const { icon, label } = MODE_LABELS[mode]
              const active = editorMode === mode
              return (
                <button
                  key={mode}
                  onClick={() => setEditorMode(mode)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-headline font-bold transition-all ${
                    active
                      ? 'bg-primary/15 text-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">{icon}</span>
                  {label}
                </button>
              )
            })}
          </div>
        )}

        {showStats && (
          <div className="flex items-center gap-1 mr-2">
            <button
              onClick={undo}
              disabled={!canUndo}
              className="p-2 text-on-surface-variant hover:text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="Undo"
            >
              <span className="material-symbols-outlined">undo</span>
            </button>
            <button
              onClick={redo}
              disabled={!canRedo}
              className="p-2 text-on-surface-variant hover:text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="Redo"
            >
              <span className="material-symbols-outlined">redo</span>
            </button>
          </div>
        )}
        {showStats && (activity || (isMulti && activitySet?.activities.length)) && (
          <button
            onClick={async () => {
              if (!user) {
                setAuthGateOpen(true)
                return
              }
              try {
                await saveDraft()
              } catch (err) {
                const msg = err instanceof Error ? err.message : 'Save failed'
                window.alert(`Save failed: ${msg}`)
              }
            }}
            disabled={isSaving}
            title={user ? 'Save draft to history' : 'Sign in to save draft'}
            className="flex items-center gap-1.5 bg-surface-container-highest text-on-surface-variant border border-white/10 px-4 py-1.5 font-headline font-bold text-sm tracking-tight rounded-md hover:text-on-surface hover:border-white/20 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[16px]">
              {saveSuccess ? 'check' : isSaving ? 'hourglass_top' : 'save'}
            </span>
            {saveSuccess ? 'Saved' : isSaving ? 'Saving…' : 'Save'}
          </button>
        )}
        {showStats && (
          <button
            onClick={onExport || (() => setExportDrawerOpen(true))}
            className="bg-primary text-on-primary px-6 py-1.5 font-headline font-bold text-sm tracking-tight rounded-md hover:brightness-110 active:scale-95 transition-all"
          >
            Export
          </button>
        )}
        {!user ? (
          <button
            onClick={() => setAuthGateOpen(true)}
            className="rounded-full bg-surface-container-highest px-3 py-1.5 font-headline text-[11px] font-bold text-on-surface hover:bg-white/10 transition-all"
          >
            Sign in
          </button>
        ) : (
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-full border border-white/10 bg-surface-container-highest px-2 py-1.5 hover:border-white/20"
              title={user.email ?? 'Account'}
            >
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary/20">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="font-headline text-sm font-bold text-primary">{initial}</span>
                )}
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-headline font-bold uppercase tracking-wider ${
                  profilePending
                    ? 'border border-white/15 bg-white/5 text-on-surface-variant'
                    : isPro
                    ? 'border border-primary/35 bg-primary/15 text-primary'
                    : 'border border-white/15 bg-white/5 text-on-surface-variant'
                }`}
              >
                {profilePending ? '...' : isPro ? 'Pro' : 'Free'}
              </span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-white/10 bg-surface-container-low p-2 shadow-2xl">
                <div className="px-2 py-2 border-b border-white/10">
                  <div className="text-sm font-headline font-bold text-on-surface truncate">{displayName}</div>
                  <div className="text-[11px] text-on-surface-variant truncate">{user.email}</div>
                </div>
                <button
                  onClick={() => {
                    setMenuOpen(false)
                    navigate('/history')
                  }}
                  className="mt-1 w-full rounded-md px-3 py-2 text-left text-sm text-on-surface hover:bg-white/5 flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant">history</span>
                  History
                </button>
                {!isPro ? (
                  <button
                    onClick={() => {
                      setMenuOpen(false)
                      setUpgradeModal(true, 'topnav')
                    }}
                    className="mt-1 w-full rounded-md px-3 py-2 text-left text-sm text-primary hover:bg-primary/10"
                  >
                    Upgrade to Pro
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setMenuOpen(false)
                      navigate('/account/billing')
                    }}
                    className="mt-1 w-full rounded-md px-3 py-2 text-left text-sm text-on-surface hover:bg-white/5"
                  >
                    Manage Subscription
                  </button>
                )}
                <button
                  onMouseDown={async (e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setMenuOpen(false)
                    console.log('[trailsnap] sign out click')
                    try {
                      await signOut()
                      console.log('[trailsnap] sign out finished')
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : 'Sign out failed.'
                      window.alert(msg)
                    }
                  }}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                  }}
                  className="mt-1 w-full rounded-md px-3 py-2 text-left text-sm text-on-surface-variant hover:bg-white/5 hover:text-on-surface"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}
