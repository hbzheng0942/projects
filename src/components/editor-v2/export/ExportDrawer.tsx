import { useEffect, useState } from 'react'
import { toPng } from 'html-to-image'
import { useStore } from '../../../store'
import { useExport } from '../../../hooks/useExport'

type Resolution = 1 | 2 | 3
type Format = 'png' | 'jpg' | 'webp'

export function ExportDrawer() {
  const open = useStore((s) => s.exportDrawerOpen)
  const setOpen = useStore((s) => s.setExportDrawerOpen)
  const canvasSize = useStore((s) => s.canvasSize)

  const [resolution, setResolution] = useState<Resolution>(2)
  const [format, setFormat] = useState<Format>('png')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)

  const { isExporting, downloadCard, copyToClipboard } = useExport()

  // Snapshot the on-screen canvas when the drawer opens.
  // Map tiles are captured via DOM → toPng; WebGL canvases may render blank
  // in the preview (the actual export uses mapInstance.getCanvas() compositing).
  useEffect(() => {
    if (!open) {
      setPreviewUrl(null)
      setPreviewError(null)
      return
    }
    let cancelled = false
    const run = async () => {
      try {
        const el = document.getElementById('card-canvas')
        if (!el) {
          setPreviewError('Card not ready')
          return
        }
        const dataUrl = await toPng(el, {
          pixelRatio: 1,
          cacheBust: true,
          skipFonts: true,
          width: canvasSize.width,
          height: canvasSize.height,
          style: {
            // Neutralize the on-screen fit-to-screen transform for snapshot.
            transform: 'none',
            transformOrigin: 'top left',
          },
        })
        if (!cancelled) setPreviewUrl(dataUrl)
      } catch (err) {
        if (!cancelled) setPreviewError(err instanceof Error ? err.message : 'Preview failed')
      }
    }
    // Defer one frame so the drawer paint doesn't race the capture.
    const raf = requestAnimationFrame(run)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [open, canvasSize.width, canvasSize.height])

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
          {/* Preview */}
          <div className="space-y-3">
            <label className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">
              Card Preview
            </label>
            <div
              className="w-full bg-surface-container-lowest rounded-xl overflow-hidden border border-white/5 relative"
              style={{ aspectRatio: `${canvasSize.width}/${canvasSize.height}` }}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Card preview"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-on-surface-variant text-[11px] font-headline">
                  {previewError ? (
                    <>
                      <span className="material-symbols-outlined text-2xl opacity-40">error</span>
                      <span className="opacity-60">{previewError}</span>
                    </>
                  ) : (
                    <>
                      <div className="w-5 h-5 border-2 border-primary/60 border-t-transparent rounded-full animate-spin" />
                      <span className="opacity-60">Generating preview…</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Resolution */}
          <div className="space-y-3">
            <label className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">
              Resolution
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 3] as Resolution[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setResolution(r)}
                  className={`py-2.5 rounded-md text-xs font-headline font-bold transition-all ${
                    resolution === r
                      ? 'border border-primary/50 bg-primary/10 text-primary'
                      : 'border border-white/5 bg-surface-container text-on-surface-variant hover:border-white/20'
                  }`}
                >
                  {r === 2 ? '2x HD' : `${r}x`}
                </button>
              ))}
            </div>
            <p className="text-[9px] text-on-surface-variant/60 font-headline">
              {resolutionLabel(resolution)}
            </p>
          </div>

          {/* Format */}
          <div className="space-y-3">
            <label className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">
              Format
            </label>
            <div className="flex gap-2">
              {(['png', 'jpg', 'webp'] as Format[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`flex-1 py-2.5 rounded-md text-xs font-headline font-bold uppercase transition-all ${
                    format === f
                      ? 'border border-primary/50 bg-primary/10 text-primary'
                      : 'border border-white/5 bg-surface-container text-on-surface-variant hover:border-white/20'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-surface-container/50 border-t border-white/5 space-y-3">
          <button
            onClick={() => downloadCard(resolution, format)}
            disabled={isExporting}
            className="w-full py-4 bg-primary text-on-primary font-headline font-bold text-sm rounded-md flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {isExporting ? (
              <div className="w-5 h-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span className="material-symbols-outlined text-lg">download</span>
                Download {format.toUpperCase()} · {resolution}x
              </>
            )}
          </button>
          <button
            onClick={() => copyToClipboard(resolution)}
            disabled={isExporting}
            className="w-full py-4 border border-white/10 hover:bg-white/5 text-on-surface font-headline font-bold text-sm rounded-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-lg">content_copy</span>
            Copy to clipboard
          </button>
        </div>
      </div>
    </>
  )
}
