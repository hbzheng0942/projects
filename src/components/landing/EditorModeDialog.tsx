import { useEffect } from 'react'
import { useStore } from '../../store'
import type { EditorMode } from '../../types/canvas'

interface EditorModeDialogProps {
  open: boolean
  onClose: () => void
  /** Called after a mode is picked. If omitted, navigates to /editor (legacy). */
  onChosen?: (mode: EditorMode) => void
}

const MODES: { mode: EditorMode; icon: string; title: string; sub: string; accent: string }[] = [
  {
    mode: 'map',
    icon: 'map',
    title: 'Map Editor',
    sub: 'Stylised map background',
    accent: 'from-primary/20 to-transparent',
  },
  {
    mode: 'photo',
    icon: 'image',
    title: 'Photo Editor',
    sub: 'Your photo as background',
    accent: 'from-sky-400/20 to-transparent',
  },
]

export function EditorModeDialog({ open, onClose, onChosen }: EditorModeDialogProps) {
  const setEditorMode = useStore((s) => s.setEditorMode)

  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  function choose(mode: EditorMode) {
    setEditorMode(mode)
    if (onChosen) onChosen(mode)
    else window.location.assign('/editor')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-surface-container rounded-2xl shadow-2xl border border-white/8 overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-7 pb-5 border-b border-white/5">
          <h2 className="font-headline font-black text-3xl text-primary leading-tight tracking-tight">
            Have an Aha Moment?
          </h2>
          <p className="text-[12px] text-on-surface-variant font-headline mt-2">
            You can switch between modes any time in the editor
          </p>
        </div>

        {/* Mode cards */}
        <div className="flex gap-3 p-4">
          {MODES.map(({ mode, icon, title, sub, accent }) => (
            <button
              key={mode}
              onClick={() => choose(mode)}
              className="flex-1 relative rounded-xl border border-white/8 bg-surface-container-high hover:border-primary/40 hover:bg-surface-container-highest transition-all group overflow-hidden"
            >
              {/* Gradient background on hover */}
              <div className={`absolute inset-0 bg-gradient-to-b ${accent} opacity-0 group-hover:opacity-100 transition-opacity`} />

              <div className="relative flex flex-col items-center gap-3 px-4 py-8">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <span className="material-symbols-outlined text-primary text-3xl">{icon}</span>
                </div>
                <div className="text-center">
                  <p className="font-headline font-bold text-on-surface text-[15px]">{title}</p>
                  <p className="font-headline text-[11px] text-on-surface-variant mt-0.5">{sub}</p>
                </div>
                <div className="mt-1 w-full py-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                  <span className="font-headline text-[11px] font-bold text-primary uppercase tracking-wider">
                    Select
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Dismiss */}
        <div className="px-4 pb-4 text-center">
          <button
            onClick={onClose}
            className="text-[11px] font-headline text-on-surface-variant hover:text-on-surface transition-colors uppercase tracking-wider"
          >
            Cancel — go back
          </button>
        </div>
      </div>
    </div>
  )
}
