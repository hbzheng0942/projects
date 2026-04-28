import { useState, useCallback } from 'react'
import { toPng, toJpeg } from 'html-to-image'
import { useStore } from '../store'
import { getCard, upsertCard } from '../lib/db/local'
import { serializeDesign, downscaleDataUrl } from '../lib/db/serializeDesign'

type ExportFormat = 'png' | 'jpg' | 'webp'

export function useExport() {
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const exportCard = useCallback(
    async (scale: 1 | 2 | 3, format: ExportFormat = 'png') => {
      setIsExporting(true)
      setExportError(null)

      try {
        const store = useStore.getState()
        const { canvasSize, mapInstance, multiMapInstances } = store

        // 1. Deselect all widgets
        store.setSelectedWidget(null)
        await new Promise((r) => requestAnimationFrame(r))
        await new Promise((r) => requestAnimationFrame(r))

        // 2. Wait for fonts
        await document.fonts.ready

        const canvasEl = document.getElementById('card-canvas')
        if (!canvasEl) throw new Error('Canvas element not found')

        const targetW = canvasSize.width * scale
        const targetH = canvasSize.height * scale
        const canvasRect = canvasEl.getBoundingClientRect()
        const zoom = store.canvasZoom || 1

        // Capture single-flow mapbox canvas natively when present
        let singleMapDataUrl: string | null = null
        if (mapInstance) {
          try {
            singleMapDataUrl = mapInstance.getCanvas().toDataURL('image/png')
          } catch {
            console.warn('Failed to capture map canvas directly')
          }
        }

        // Capture every registered multi-map canvas + its rect inside #card-canvas
        interface MultiMapCapture {
          dataUrl: string
          rect: { x: number; y: number; w: number; h: number }
        }
        const multiMapCaptures: MultiMapCapture[] = []
        for (const map of Object.values(multiMapInstances)) {
          if (!map) continue
          try {
            const container = map.getContainer()
            if (!container) continue
            const r = container.getBoundingClientRect()
            const rect = {
              x: (r.left - canvasRect.left) / zoom,
              y: (r.top - canvasRect.top) / zoom,
              w: r.width / zoom,
              h: r.height / zoom,
            }
            const dataUrl = map.getCanvas().toDataURL('image/png')
            multiMapCaptures.push({ dataUrl, rect })
          } catch {
            console.warn('Failed to capture multi-map canvas directly')
          }
        }

        // Full-DOM capture
        const captureOptions = {
          width: targetW,
          height: targetH,
          style: {
            transform: 'scale(1)',
            transformOrigin: 'top left',
          },
          pixelRatio: scale,
        }

        let dataUrl: string
        if (format === 'jpg') {
          dataUrl = await toJpeg(canvasEl, { ...captureOptions, quality: 0.95 })
        } else {
          dataUrl = await toPng(canvasEl, captureOptions)
        }

        // Composite mapbox canvases on top for crisp output
        const needsComposite = singleMapDataUrl || multiMapCaptures.length > 0
        if (needsComposite) {
          const offscreen = document.createElement('canvas')
          offscreen.width = targetW
          offscreen.height = targetH
          const ctx = offscreen.getContext('2d')
          if (ctx) {
            const baseImg = await loadImage(dataUrl)
            ctx.drawImage(baseImg, 0, 0, targetW, targetH)

            if (singleMapDataUrl) {
              const mapWidgetPos = store.mapWidget
              const mapImg = await loadImage(singleMapDataUrl)
              ctx.drawImage(
                mapImg,
                mapWidgetPos.x * scale,
                mapWidgetPos.y * scale,
                mapWidgetPos.width * scale,
                mapWidgetPos.height * scale,
              )
            }

            for (const cap of multiMapCaptures) {
              const img = await loadImage(cap.dataUrl)
              ctx.drawImage(
                img,
                cap.rect.x * scale,
                cap.rect.y * scale,
                cap.rect.w * scale,
                cap.rect.h * scale,
              )
            }

            dataUrl = offscreen.toDataURL(format === 'jpg' ? 'image/jpeg' : 'image/png', 0.95)
          }
        }

        // Persist the rendered card to local history (best-effort).
        // Uses the freshly produced full-resolution dataUrl, downscaled to a
        // grid-friendly thumbnail so IndexedDB stays small.
        const { currentCardId, currentActivityId } = useStore.getState()
        if (currentCardId && currentActivityId) {
          try {
            const existing = await getCard(currentCardId)
            const thumbnailDataUrl = await downscaleDataUrl(dataUrl, 320)
            await upsertCard({
              id: currentCardId,
              activityId: currentActivityId,
              design: serializeDesign(useStore.getState()),
              thumbnailDataUrl,
              updatedAt: Date.now(),
              cloudId: existing?.cloudId ?? null,
            })
          } catch (dbErr) {
            console.warn('[trailsnap] failed to save card history on export:', dbErr)
          }
        }

        return dataUrl
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Export failed'
        setExportError(msg)
        throw err
      } finally {
        setIsExporting(false)
      }
    },
    []
  )

  const downloadCard = useCallback(
    async (scale: 1 | 2 | 3, format: ExportFormat = 'png') => {
      const dataUrl = await exportCard(scale, format)
      if (!dataUrl) return

      const link = document.createElement('a')
      link.download = `trailsnap-${scale}x.${format}`
      link.href = dataUrl
      link.click()
    },
    [exportCard]
  )

  const copyToClipboard = useCallback(
    async (scale: 1 | 2 | 3) => {
      const dataUrl = await exportCard(scale, 'png')
      if (!dataUrl) return

      const response = await fetch(dataUrl)
      const blob = await response.blob()
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ])
    },
    [exportCard]
  )

  return { isExporting, exportError, downloadCard, copyToClipboard }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}
