import { useState, useRef, useEffect, useCallback } from 'react'

interface ColorPickerPopoverProps {
  color: string
  onChange: (color: string) => void
  onClose: () => void
  anchorRef: React.RefObject<HTMLButtonElement | null>
}

export function ColorPickerPopover({ color, onChange, onClose, anchorRef }: ColorPickerPopoverProps) {
  const [hex, setHex] = useState(color.replace('#', ''))
  const popoverRef = useRef<HTMLDivElement>(null)
  const nativeRef = useRef<HTMLInputElement>(null)

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        anchorRef.current &&
        !anchorRef.current.contains(e.target as Node)
      ) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [onClose, anchorRef])

  const applyHex = useCallback((value: string) => {
    const cleaned = value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6)
    setHex(cleaned)
    if (cleaned.length === 6) onChange(`#${cleaned}`)
  }, [onChange])

  const currentHex = hex.length === 6 ? `#${hex}` : color

  // Open native picker immediately after "+" click opens this popover.
  useEffect(() => {
    const input = nativeRef.current
    if (!input) return
    const timer = window.setTimeout(() => {
      if (typeof input.showPicker === 'function') input.showPicker()
      else input.click()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div
      ref={popoverRef}
      className="absolute left-0 top-full mt-2 z-50 bg-surface-container-high border border-white/10 rounded-xl p-3 shadow-xl space-y-2 w-44"
    >
      <input
        ref={nativeRef}
        type="color"
        value={currentHex}
        onChange={(e) => {
          const val = e.target.value.replace('#', '')
          setHex(val)
          onChange(e.target.value)
        }}
        className="w-full h-20 rounded-lg border border-white/10 bg-surface-container-highest cursor-pointer"
      />

      <div
        className="w-full h-8 rounded-md border border-white/10"
        style={{ backgroundColor: currentHex }}
      />

      {/* HEX input */}
      <div className="flex items-center gap-1.5 bg-surface-container-highest rounded-md px-2 py-1.5 border border-white/10">
        <span className="text-[11px] text-on-surface-variant font-headline select-none">#</span>
        <input
          type="text"
          value={hex.toUpperCase()}
          onChange={(e) => applyHex(e.target.value)}
          maxLength={6}
          placeholder="00FF88"
          className="flex-1 bg-transparent text-[11px] font-headline text-on-surface outline-none uppercase tracking-wider min-w-0"
        />
      </div>
    </div>
  )
}
