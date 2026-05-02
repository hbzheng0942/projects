import { useState } from 'react'
import { useStore } from '../../../store'
import { CANVAS_SIZE_LABELS, CANVAS_SIZE_DESCRIPTIONS } from '../../../lib/constants'
import type { CanvasPreset } from '../../../types/canvas'

const presets: CanvasPreset[] = ['1:1', '3:4', '9:16', '16:9']

export function CanvasSizeSection() {
  const canvasSize = useStore((s) => s.canvasSize)
  const setCanvasSize = useStore((s) => s.setCanvasSize)
  const setCustomCanvasDimensions = useStore((s) => s.setCustomCanvasDimensions)

  const [customW, setCustomW] = useState(String(canvasSize.width))
  const [customH, setCustomH] = useState(String(canvasSize.height))

  const applyCustom = () => {
    const w = Math.max(200, Math.min(4000, parseInt(customW) || canvasSize.width))
    const h = Math.max(200, Math.min(4000, parseInt(customH) || canvasSize.height))
    setCustomCanvasDimensions(w, h)
    setCustomW(String(w))
    setCustomH(String(h))
  }

  return (
    <section className="mt-auto pt-4 border-t border-white/5 space-y-3">
      <div>
        <label className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
          Canvas Format
        </label>
        <p className="text-[9px] text-on-surface-variant font-headline mt-1">
          Share as you want
        </p>
      </div>
      <div className="space-y-1">
        {presets.map((preset) => {
          const isSelected = canvasSize.preset === preset
          return (
            <button
              key={preset}
              onClick={() => setCanvasSize(preset)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-all ${
                isSelected
                  ? 'bg-primary/10 border-l-[3px] border-primary text-on-surface'
                  : 'text-on-surface-variant hover:bg-white/5'
              }`}
            >
              <span className="font-headline text-[11px] font-bold w-8">{preset}</span>
              <span className="text-[10px] font-headline">{CANVAS_SIZE_LABELS[preset]}</span>
              <span className="text-[9px] text-on-surface-variant/60 ml-auto">{CANVAS_SIZE_DESCRIPTIONS[preset]}</span>
            </button>
          )
        })}
      </div>

      {/* Custom dimensions */}
      <div className="pt-2 border-t border-white/5 space-y-1.5">
        <p className="text-[9px] font-headline text-on-surface-variant uppercase tracking-widest">
          Custom Size (px)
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
            placeholder="W"
            className="w-full bg-surface-container-highest border border-white/10 rounded px-2 py-0.5 text-[11px] font-headline text-on-surface outline-none focus:border-primary/50 text-center"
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
            placeholder="H"
            className="w-full bg-surface-container-highest border border-white/10 rounded px-2 py-0.5 text-[11px] font-headline text-on-surface outline-none focus:border-primary/50 text-center"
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
