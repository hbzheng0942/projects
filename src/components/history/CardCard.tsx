import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { CardRow } from '../../lib/cloud/cards'
import { renameCard, deleteCard } from '../../lib/cloud/cards'

interface Props {
  row: CardRow
  userId: string
  isFavorite: boolean
  onToggleFavorite: (id: string) => void
  onChange: () => void
}

export function CardCard({ row, userId, isFavorite, onToggleFavorite, onChange }: Props) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [titleDraft, setTitleDraft] = useState(row.title)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [menuOpen])

  const isDraft = row.status === 'draft'
  const path = row.kind === 'multi' ? '/editor/multi' : '/editor'

  function handleOpen() {
    if (renaming) return
    navigate(`${path}?cardId=${encodeURIComponent(row.id)}`)
  }

  async function handleRename() {
    const next = titleDraft.trim()
    if (!next || next === row.title) {
      setRenaming(false)
      setTitleDraft(row.title)
      return
    }
    try {
      await renameCard(row.id, next)
      onChange()
    } catch (err) {
      console.error(err)
    }
    setRenaming(false)
  }

  async function handleDelete() {
    setMenuOpen(false)
    if (!confirm(`Delete "${row.title}"? This cannot be undone.`)) return
    try {
      await deleteCard(row.id, userId)
      onChange()
    } catch (err) {
      console.error(err)
      alert('Delete failed')
    }
  }

  return (
    <div
      onClick={handleOpen}
      className="group relative overflow-hidden rounded-xl bg-surface-container border border-white/5 hover:border-primary/40 transition-all text-left cursor-pointer"
    >
      <div className="aspect-[1/1] w-full bg-surface-container-highest overflow-hidden relative">
        {row.thumbnail_url ? (
          <img
            src={row.thumbnail_url}
            alt={row.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined text-[40px]">
              {row.kind === 'multi' ? 'grid_view' : 'route'}
            </span>
          </div>
        )}

        {/* Draft / Exported badge */}
        <span
          className={`absolute top-2 left-2 font-headline font-bold text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full border ${
            isDraft
              ? 'bg-surface-container/90 text-on-surface-variant border-white/10'
              : 'bg-primary/20 text-primary border-primary/30'
          }`}
        >
          {isDraft ? 'Draft' : 'Exported'}
        </span>

        {/* Multi badge */}
        {row.kind === 'multi' && (
          <span className="absolute top-2 right-16 font-headline font-bold text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-surface-container/90 text-on-surface-variant border border-white/10">
            Multi · {row.activity_ids.length}
          </span>
        )}

        {/* Favorite star */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleFavorite(row.id)
          }}
          className={`absolute top-1.5 right-9 p-1 rounded-full transition-colors ${
            isFavorite
              ? 'bg-warning/20 text-warning hover:bg-warning/30'
              : 'bg-surface-container/80 text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }`}
          title={isFavorite ? 'Unfavorite' : 'Favorite'}
        >
          <span className="material-symbols-outlined text-[18px]">
            {isFavorite ? 'star' : 'star_outline'}
          </span>
        </button>

        {/* Kebab menu */}
        <div ref={menuRef} className="absolute top-1.5 right-1.5">
          <button
            onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v) }}
            className="p-1 rounded-full bg-surface-container/80 hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
            title="More"
          >
            <span className="material-symbols-outlined text-[18px]">more_vert</span>
          </button>
          {menuOpen && (
            <div
              className="absolute right-0 top-full mt-1 min-w-[140px] rounded-lg bg-surface-container-highest border border-white/10 shadow-lg overflow-hidden z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => { setMenuOpen(false); setRenaming(true); setTitleDraft(row.title) }}
                className="w-full text-left px-3 py-2 text-[12px] font-headline text-on-surface hover:bg-white/5 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
                Rename
              </button>
              <button
                onClick={handleDelete}
                className="w-full text-left px-3 py-2 text-[12px] font-headline text-error hover:bg-error/10 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="px-3 py-2.5 space-y-0.5">
        {renaming ? (
          <input
            autoFocus
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRename()
              if (e.key === 'Escape') { setRenaming(false); setTitleDraft(row.title) }
            }}
            className="w-full bg-surface-container-highest text-sm font-headline font-bold text-on-surface rounded px-1.5 py-0.5 outline-none ring-1 ring-primary/50"
          />
        ) : (
          <div className="text-sm font-headline font-bold text-on-surface truncate">
            {row.title}
          </div>
        )}
        <div className="text-[10px] text-on-surface-variant font-headline uppercase tracking-wider">
          Updated {new Date(row.updated_at).toLocaleDateString()}
        </div>
      </div>
    </div>
  )
}
