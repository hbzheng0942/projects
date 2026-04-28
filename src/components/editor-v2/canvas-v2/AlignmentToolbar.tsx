import type { AlignOp } from './selection'

interface AlignmentToolbarProps {
  onAlign: (op: AlignOp) => void
  canDistribute: boolean
}

const BTN_CLASS =
  'h-8 w-8 grid place-items-center rounded-md text-on-surface hover:bg-white/10 active:scale-95 transition'

/**
 * Floating toolbar that appears above the canvas whenever 2+ slots are
 * selected. Distribute-H/V buttons are disabled until the selection contains
 * at least 3 slots (a 2-slot distribute is ambiguous).
 */
export function AlignmentToolbar({ onAlign, canDistribute }: AlignmentToolbarProps) {
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 glass rounded-lg px-2 py-1.5 flex items-center gap-0.5 shadow-lg">
      <IconBtn title="Align Left" icon="align_horizontal_left" op="left" on={onAlign} />
      <IconBtn title="Align Center" icon="align_horizontal_center" op="center" on={onAlign} />
      <IconBtn title="Align Right" icon="align_horizontal_right" op="right" on={onAlign} />
      <div className="w-px h-5 bg-white/15 mx-1" />
      <IconBtn title="Align Top" icon="align_vertical_top" op="top" on={onAlign} />
      <IconBtn title="Align Middle" icon="align_vertical_center" op="middle" on={onAlign} />
      <IconBtn title="Align Bottom" icon="align_vertical_bottom" op="bottom" on={onAlign} />
      <div className="w-px h-5 bg-white/15 mx-1" />
      <IconBtn
        title="Distribute Horizontally"
        icon="horizontal_distribute"
        op="distribute-h"
        on={onAlign}
        disabled={!canDistribute}
      />
      <IconBtn
        title="Distribute Vertically"
        icon="vertical_distribute"
        op="distribute-v"
        on={onAlign}
        disabled={!canDistribute}
      />
    </div>
  )
}

function IconBtn({
  title,
  icon,
  op,
  on,
  disabled,
}: {
  title: string
  icon: string
  op: AlignOp
  on: (op: AlignOp) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={() => on(op)}
      className={`${BTN_CLASS} ${disabled ? 'opacity-30 pointer-events-none' : ''}`}
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
    </button>
  )
}
