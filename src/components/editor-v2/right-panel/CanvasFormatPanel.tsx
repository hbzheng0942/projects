import { useState } from 'react'
import { useStore } from '../../../store'
import { CANVAS_SIZE_LABELS } from '../../../lib/constants'
import type { CanvasPreset } from '../../../types/canvas'

const PRESETS: CanvasPreset[] = ['1:1', '3:4', '9:16', '16:9']

export function CanvasFormatPanel() {
  const canvasSize = useStore((s) => s.canvasSize)
  const canvasPreset = useStore((s) => s.canvasSize.preset)
  const setCanvasSize = useStore((s) => s.setCanvasSize)
  const setCustomCanvasDimensions = useStore((s) => s.setCustomCanvasDimensions)
  const [customW, setCustomW] = useState(String(canvasSize.width))
  const [customH, setCustomH] = useState(String(canvasSize.height))

  const applyCustom = () => {
    const w = Math.max(200, Math.min(4000, parseInt(customW, 10) || canvasSize.width))
    const h = Math.max(200, Math.min(4000, parseInt(customH, 10) || canvasSize.height))
    setCustomCanvasDimensions(w, h)
    setCustomW(String(w))
    setCustomH(String(h))
  }

  return (
    <section className="space-y-2 border-t border-white/5 pt-3">
      <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-primary">
        Canvas
      </label>
      <select
        value={canvasPreset}
        onChange={(e) => setCanvasSize(e.target.value as CanvasPreset)}
        className="w-full bg-surface-container-highest border border-white/10 rounded-md px-2 py-1.5 text-[10px] font-headline text-on-surface outline-none focus:border-primary/40"
      >
        {PRESETS.map((preset) => (
          <option key={preset} value={preset}>
            {preset} · {CANVAS_SIZE_LABELS[preset]}
          </option>
        ))}
      </select>

      <div className="pt-1 border-t border-white/5 space-y-1.5">
        <p className="text-[9px] font-headline text-on-surface-variant uppercase tracking-widest">
          Custom size (px)
        </p>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            value={customW}
            min={200}
            max={4000}
            onChange={(e) => setCustomW(e.target.value)}
            onBlur={applyCustom}
            onKeyDown={(e) => e.key === 'Enter' && applyCustom()}
            className="w-full bg-surface-container-highest border border-white/10 rounded px-2 py-0.5 text-[10px] font-headline text-on-surface outline-none focus:border-primary/50 text-center"
          />
          <span className="text-on-surface-variant text-[10px] shrink-0">×</span>
          <input
            type="number"
            value={customH}
            min={200}
            max={4000}
            onChange={(e) => setCustomH(e.target.value)}
            onBlur={applyCustom}
            onKeyDown={(e) => e.key === 'Enter' && applyCustom()}
            className="w-full bg-surface-container-highest border border-white/10 rounded px-2 py-0.5 text-[10px] font-headline text-on-surface outline-none focus:border-primary/50 text-center"
          />
          <button
            onClick={applyCustom}
            className="shrink-0 px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-primary text-[10px] font-headline font-bold hover:bg-primary/20 transition-colors"
          >
            ✓
          </button>
        </div>
      </div>
    </section>
  )
}
