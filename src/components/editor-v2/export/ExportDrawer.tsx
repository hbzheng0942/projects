import { useState } from 'react'
import { useStore } from '../../../store'
import { useExport } from '../../../hooks/useExport'
import { ProGate } from '../../auth/ProGate'
import { usePermissions } from '../../../hooks/usePermissions'

type Resolution = 1 | 2 | 3
type Format = 'png' | 'jpg' | 'webp'

export function ExportDrawer() {
  const open = useStore((s) => s.exportDrawerOpen)
  const setOpen = useStore((s) => s.setExportDrawerOpen)
  const canvasSize = useStore((s) => s.canvasSize)
  const removeWatermark = useStore((s) => s.removeWatermark)
  const setRemoveWatermark = useStore((s) => s.setRemoveWatermark)
  const { permissions } = usePermissions()

  const [resolution, setResolution] = useState<Resolution>(1)
  const [format, setFormat] = useState<Format>('png')

  const { isExporting, exportError, downloadCard, copyToClipboard } = useExport()

  const effectiveResolution = Math.min(resolution, permissions.maxResolution) as Resolution
  const effectiveFormat = permissions.allowedFormats.includes(format) ? format : 'png'

  if (!open) return null

  const resolutionLabel = (r: Resolution) => {
    switch (r) {
      case 1: return `1x (${canvasSize.width}px)`
      case 2: return `2x HD (${canvasSize.width * 2}px)`
      case 3: return `3x (${canvasSize.width * 3}px)`
    }
  }

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
        onClick={() => setOpen(false)}
      />

      {/* Drawer */}
      <div className="fixed top-0 right-0 w-[400px] h-full bg-surface-container-low border-l border-white/10 shadow-2xl z-50 flex flex-col">
        {/* Header */}
        <div className="p-6 flex justify-between items-center border-b border-white/5">
          <div>
            <h2 className="text-xl font-bold font-headline tracking-tight text-on-surface">Export Card</h2>
            <span className="text-[10px] text-on-surface-variant font-headline uppercase tracking-widest">
              Ready for sharing
            </span>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-2 hover:bg-white/5 rounded-full text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Resolution */}
          <div className="space-y-3">
            <label className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">
              Resolution
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 3] as Resolution[]).map((r) => {
                const button = (
                  <button
                    key={r}
                    onClick={() => setResolution(r)}
                    className={`w-full py-2.5 rounded-md text-xs font-headline font-bold transition-all ${
                      resolution === r
                        ? 'border border-primary/50 bg-primary/10 text-primary'
                        : 'border border-white/5 bg-surface-container text-on-surface-variant hover:border-white/20'
                    }`}
                  >
                    {r === 2 ? '2x HD' : `${r}x`}
                  </button>
                )
                if (r === 1) return button
                return (
                  <ProGate key={`res-${r}`} feature="maxResolution" value={r}>
                    {button}
                  </ProGate>
                )
              })}
            </div>
            <p className="text-[9px] text-on-surface-variant/60 font-headline">
              {resolutionLabel(effectiveResolution)}
            </p>
          </div>

          {/* Format */}
          <div className="space-y-3">
            <label className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">
              Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['png', 'jpg', 'webp'] as Format[]).map((f) => {
                const button = (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`w-full py-2.5 rounded-md text-xs font-headline font-bold uppercase transition-all ${
                      format === f
                        ? 'border border-primary/50 bg-primary/10 text-primary'
                        : 'border border-white/5 bg-surface-container text-on-surface-variant hover:border-white/20'
                    }`}
                  >
                    {f}
                  </button>
                )
                if (f === 'png') return button
                return (
                  <ProGate key={`fmt-${f}`} feature="allowedFormats" value={f}>
                    {button}
                  </ProGate>
                )
              })}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">
              Watermark
            </label>
            <ProGate feature="canRemoveWatermark">
              <button
                onClick={() => setRemoveWatermark(!removeWatermark)}
                className={`w-full flex items-center justify-between rounded-md border px-3 py-2 text-xs font-headline ${
                  removeWatermark
                    ? 'border-primary/50 bg-primary/10 text-primary'
                    : 'border-white/10 bg-surface-container text-on-surface-variant'
                }`}
              >
                <span>Remove TrailSnap watermark</span>
                <span className="material-symbols-outlined text-[16px]">
                  {removeWatermark ? 'toggle_on' : 'toggle_off'}
                </span>
              </button>
            </ProGate>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-surface-container/50 border-t border-white/5 space-y-3">
          <button
            onClick={async () => {
              try {
                await downloadCard(effectiveResolution, effectiveFormat)
              } catch {
                // Error is surfaced via useExport.exportError
              }
            }}
            disabled={isExporting}
            className="w-full py-4 bg-primary text-on-primary font-headline font-bold text-sm rounded-md flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {isExporting ? (
              <div className="w-5 h-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span className="material-symbols-outlined text-lg">download</span>
                Download {effectiveFormat.toUpperCase()} · {effectiveResolution}x
              </>
            )}
          </button>
          <button
            onClick={async () => {
              try {
                await copyToClipboard(effectiveResolution)
              } catch {
                // Error is surfaced via useExport.exportError
              }
            }}
            disabled={isExporting}
            className="w-full py-4 border border-white/10 hover:bg-white/5 text-on-surface font-headline font-bold text-sm rounded-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-lg">content_copy</span>
            Copy to clipboard
          </button>
          {exportError && (
            <p className="text-[11px] leading-snug text-warning font-headline">
              {exportError}
            </p>
          )}
        </div>
      </div>
    </>
  )
}
