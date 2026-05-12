import { useState, useCallback } from 'react'
import { toCanvas, toJpeg } from 'html-to-image'
import { useStore } from '../store'
import { supabase } from '../lib/supabase'
import { serializeDesign, serializeMultiDesign } from '../lib/cloud/serialize'
import { uploadActivityBlob, upsertActivity } from '../lib/cloud/activities'
import { uploadCardThumbnail, upsertCard, getCardById } from '../lib/cloud/cards'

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

        // 2. Wait for fonts (including Material Symbols)
        await document.fonts.ready
        // Force Material Symbols to load by checking specific glyph
        const testSpan = document.createElement('span')
        testSpan.className = 'material-symbols-outlined'
        testSpan.style.visibility = 'hidden'
        testSpan.textContent = 'location_on'
        document.body.appendChild(testSpan)
        await new Promise(r => setTimeout(r, 100)) // Give font time to render
        testSpan.remove()

        const canvasEl = document.getElementById('card-canvas')
        if (!canvasEl) throw new Error('Canvas element not found')

        const targetW = canvasSize.width * scale
        const targetH = canvasSize.height * scale
        const canvasRect = canvasEl.getBoundingClientRect()
        const zoom = store.canvasZoom || 1

        // Helper: compute a map container's rect relative to #card-canvas in canvas-native px
        function mapRect(container: HTMLElement) {
          const r = container.getBoundingClientRect()
          return {
            x: (r.left - canvasRect.left) / zoom,
            y: (r.top - canvasRect.top) / zoom,
            w: r.width / zoom,
            h: r.height / zoom,
          }
        }

        // Capture single-flow mapbox canvas natively when present
        interface SingleMapCapture {
          dataUrl: string
          rect: { x: number; y: number; w: number; h: number }
        }
        let singleMapCapture: SingleMapCapture | null = null
        if (mapInstance) {
          try {
            const container = mapInstance.getContainer()
            singleMapCapture = {
              dataUrl: mapInstance.getCanvas().toDataURL('image/png'),
              rect: mapRect(container),
            }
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
            const dataUrl = map.getCanvas().toDataURL('image/png')
            multiMapCaptures.push({ dataUrl, rect: mapRect(container) })
          } catch {
            console.warn('Failed to capture multi-map canvas directly')
          }
        }

        const captureOptions = {
          width: canvasSize.width,
          height: canvasSize.height,
          style: {
            transform: 'none',
            transformOrigin: 'top left',
          },
          pixelRatio: scale,
          cacheBust: true,
          preferredFontFormat: 'woff2' as const,
          fontEmbedCSS: '',
        }

        let dataUrl: string
        if (format === 'jpg') {
          dataUrl = await toJpeg(canvasEl, { ...captureOptions, quality: 0.95 })
        } else if (format === 'webp') {
          const canvas = await toCanvas(canvasEl, captureOptions)
          dataUrl = canvas.toDataURL('image/webp', 0.95)
        } else {
          const canvas = await toCanvas(canvasEl, captureOptions)
          dataUrl = canvas.toDataURL('image/png')
        }

        // Composite mapbox canvases on top for crisp output
        const needsComposite = singleMapCapture || multiMapCaptures.length > 0
        if (needsComposite) {
          const offscreen = document.createElement('canvas')
          offscreen.width = targetW
          offscreen.height = targetH
          const ctx = offscreen.getContext('2d')
          if (ctx) {
            const baseImg = await loadImage(dataUrl)
            ctx.drawImage(baseImg, 0, 0, targetW, targetH)

            if (singleMapCapture) {
              const { dataUrl: mapDataUrl, rect } = singleMapCapture
              const mapImg = await loadImage(mapDataUrl)
              ctx.drawImage(
                mapImg,
                rect.x * scale,
                rect.y * scale,
                rect.w * scale,
                rect.h * scale,
              )
              // Re-draw start/end markers (DOM overlays not captured by WebGL canvas)
              if (mapInstance && store.activity) {
                const coords = store.activity.geojson.geometry.coordinates as [number, number][]
                drawMarkers(ctx, mapInstance, coords, rect, scale)
              }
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

            const mimeType = format === 'jpg'
              ? 'image/jpeg'
              : format === 'webp'
                ? 'image/webp'
                : 'image/png'
            dataUrl = offscreen.toDataURL(mimeType, 0.95)
          }
        }

        // Persist to cloud history *only* when the user is signed in.
        let cloudSaveFailedMessage: string | null = null
        try {
          const { data: sessionData } = await supabase.auth.getSession()
          const user = sessionData.session?.user
          if (user) {
            const state = useStore.getState()
            const isMulti = !!state.activitySet && state.activitySet.activities.length > 0

            const existing = state.currentCardId ? await getCardById(state.currentCardId) : null
            const cardId = existing?.id ?? crypto.randomUUID()

            let activityIds: string[] = []
            let title = existing?.title ?? 'Untitled'
            let design: ReturnType<typeof serializeDesign> | ReturnType<typeof serializeMultiDesign>
            let kind: 'single' | 'multi'

            if (isMulti) {
              const set = state.activitySet!
              for (const r of set.activities) {
                if (!r.data || r.parseError) continue
                const ext = (r.fileName.split('.').pop() ?? 'gpx').toLowerCase()
                const cloudActivityId = cloudScopedActivityId(user.id, r.id)
                if (r.file) {
                  const blobPath = await uploadActivityBlob(user.id, cloudActivityId, ext, r.file)
                  await upsertActivity({
                    id: cloudActivityId,
                    userId: user.id,
                    fileName: r.fileName,
                    ext,
                    parsed: r.data,
                    blobPath,
                  })
                }
                activityIds.push(cloudActivityId)
              }
              if (!existing) title = `Multi-Activity (${activityIds.length})`
              design = serializeMultiDesign(state)
              kind = 'multi'
            } else if (state.activity && state.currentFile && state.currentFileHash) {
              const ext = (state.currentFile.name.split('.').pop() ?? 'gpx').toLowerCase()
              const cloudActivityId = cloudScopedActivityId(user.id, state.currentFileHash)
              const blobPath = await uploadActivityBlob(user.id, cloudActivityId, ext, state.currentFile)
              await upsertActivity({
                id: cloudActivityId,
                userId: user.id,
                fileName: state.currentFile.name,
                ext,
                parsed: state.activity,
                blobPath,
              })
              activityIds = [cloudActivityId]
              if (!existing) title = state.currentFile.name.replace(/\.(gpx|fit|tcx|kml)$/i, '')
              design = serializeDesign(state)
              kind = 'single'
            } else {
              throw new Error('Nothing to export')
            }

            const thumbnailUrl = await uploadCardThumbnail(cardId, dataUrl, user.id).catch((err) => {
              console.warn('[trailsnap] thumbnail upload failed:', err)
              return existing?.thumbnail_url ?? null
            })

            await upsertCard({
              id: cardId,
              userId: user.id,
              title,
              kind,
              status: 'exported',
              activityIds,
              design,
              thumbnailUrl,
            })
            useStore.getState().setCurrentCardId(cardId)
          }
        } catch (cloudErr) {
          const msg = cloudErr instanceof Error ? cloudErr.message : 'Unknown cloud save error'
          cloudSaveFailedMessage = msg
          console.warn('[trailsnap] cloud save failed:', cloudErr)
        }

        if (cloudSaveFailedMessage) {
          setExportError(`Image exported, but failed to save to history: ${cloudSaveFailedMessage}`)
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
      try {
        if (!document.hasFocus()) {
          throw new Error('Window is not focused. Click anywhere in the page and try again.')
        }
        const dataUrl = await exportCard(scale, 'png')
        if (!dataUrl) return

        const response = await fetch(dataUrl)
        const blob = await response.blob()
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ])
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to copy image to clipboard'
        setExportError(msg)
        throw err
      }
    },
    [exportCard]
  )

  return { isExporting, exportError, downloadCard, copyToClipboard }
}

function cloudScopedActivityId(userId: string, localActivityId: string): string {
  if (localActivityId.startsWith(`${userId}:`)) return localActivityId
  return `${userId}:${localActivityId}`
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * Re-draws start (green dot) and end (checkered circle) markers onto the
 * offscreen canvas. Map marker elements are DOM overlays that don't appear
 * in the WebGL canvas snapshot, so we reproduce them here using map.project()
 * to convert lngLat → pixel position inside the map rect.
 */
function drawMarkers(
  ctx: CanvasRenderingContext2D,
  map: import('maplibre-gl').Map,
  coords: [number, number][],
  mapRect: { x: number; y: number; w: number; h: number },
  scale: number,
) {
  const START_MARKER_RADIUS = 8 * scale
  const START_MARKER_Y_OFFSET = 12 * scale
  const END_MARKER_RADIUS = 8 * scale
  const startLngLat = coords[0]
  const endLngLat = coords[coords.length - 1]

  // map.project() returns pixel coords within the map container (at its native size)
  const mapW = map.getContainer().offsetWidth
  const mapH = map.getContainer().offsetHeight

  function project(lngLat: [number, number]): { x: number; y: number } | null {
    try {
      const p = map.project(lngLat as [number, number])
      // Clamp to map bounds
      if (p.x < 0 || p.y < 0 || p.x > mapW || p.y > mapH) return null
      // Convert to offscreen canvas coordinates
      return {
        x: (mapRect.x + (p.x / mapW) * mapRect.w) * scale,
        y: (mapRect.y + (p.y / mapH) * mapRect.h) * scale,
      }
    } catch {
      return null
    }
  }

  // Start marker — match the live marker's bottom anchor so it sits
  // slightly above the coordinate instead of centering directly on it.
  const start = project(startLngLat)
  if (start) {
    const markerY = start.y - START_MARKER_Y_OFFSET
    ctx.save()
    ctx.beginPath()
    ctx.arc(start.x, markerY, START_MARKER_RADIUS, 0, Math.PI * 2)
    ctx.fillStyle = '#00FF88'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.lineWidth = 2 * scale
    ctx.stroke()
    ctx.restore()
  }

  // End marker — checkered circle
  const end = project(endLngLat)
  if (end) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(end.x, end.y, END_MARKER_RADIUS, 0, Math.PI * 2)
    ctx.clip()

    // White base
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(
      end.x - END_MARKER_RADIUS,
      end.y - END_MARKER_RADIUS,
      END_MARKER_RADIUS * 2,
      END_MARKER_RADIUS * 2,
    )

    // Black checker squares (2×2 grid)
    const half = END_MARKER_RADIUS
    ctx.fillStyle = '#111111'
    ctx.fillRect(end.x - half, end.y - half, half, half)
    ctx.fillRect(end.x, end.y, half, half)

    ctx.restore()

    // White border ring
    ctx.save()
    ctx.beginPath()
    ctx.arc(end.x, end.y, END_MARKER_RADIUS, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.lineWidth = 2 * scale
    ctx.stroke()
    ctx.restore()
  }
}
