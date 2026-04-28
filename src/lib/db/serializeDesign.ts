import type { TrailSnapStore } from '../../store'
import type { SerializedDesign } from './local'
import type { ActivityData } from '../../types/activity'

/**
 * Pull a fully-serializable design snapshot from the live store.
 * Used both when creating a fresh card row on upload and when updating an
 * existing card after edits / export.
 */
export function serializeDesign(s: TrailSnapStore): SerializedDesign {
  return {
    // From DesignSnapshot:
    mapStyle: s.mapStyle,
    trailStyle: { ...s.trailStyle },
    background: { ...s.background },
    templateId: s.templateId,
    slotAssignments: { ...s.slotAssignments },
    stylePresetId: s.stylePresetId,
    slotOverrides: { ...s.slotOverrides },
    // Plus extra editor state needed for full rehydration:
    canvasSize: { ...s.canvasSize },
    fontColor: s.fontColor,
    mapOpacity: s.mapOpacity,
    kmMarkers: s.kmMarkers,
    gradientEncoding: s.gradientEncoding,
    editorMode: s.editorMode,
  }
}

/**
 * Synthesise a small SVG thumbnail of the trail polyline, projected to a
 * normalised box. Fast, deterministic, and readable in the history grid even
 * before the user has exported anything.
 *
 * Returns a base64-encoded data: URL ready to drop into <img src=…>.
 */
export function synthesizeTrailThumbnail(activity: ActivityData, opts: {
  width?: number
  height?: number
  bg?: string
  stroke?: string
  strokeWidth?: number
} = {}): string {
  const W = opts.width ?? 320
  const H = opts.height ?? 240
  const bg = opts.bg ?? '#0e0e13'
  const stroke = opts.stroke ?? '#00FF88'
  const sw = opts.strokeWidth ?? 2.5

  const coords = activity.geojson.geometry.coordinates as [number, number][]
  if (coords.length === 0) {
    // Empty fallback — still a valid PNG-ish SVG so <img> doesn't break.
    return svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/></svg>`)
  }

  let minLng = Infinity, maxLng = -Infinity
  let minLat = Infinity, maxLat = -Infinity
  for (const [lng, lat] of coords) {
    if (lng < minLng) minLng = lng
    if (lng > maxLng) maxLng = lng
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
  }

  const padding = 12
  const innerW = W - padding * 2
  const innerH = H - padding * 2
  const lngRange = Math.max(1e-9, maxLng - minLng)
  const latRange = Math.max(1e-9, maxLat - minLat)
  // Preserve aspect ratio
  const scale = Math.min(innerW / lngRange, innerH / latRange)
  const offsetX = padding + (innerW - lngRange * scale) / 2
  const offsetY = padding + (innerH - latRange * scale) / 2

  // Decimate: 320×240 SVG doesn't need 10k vertices.
  const stride = Math.max(1, Math.floor(coords.length / 400))
  const points: string[] = []
  for (let i = 0; i < coords.length; i += stride) {
    const [lng, lat] = coords[i]
    const x = offsetX + (lng - minLng) * scale
    const y = offsetY + (maxLat - lat) * scale // flip Y so north is up
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  }
  // Always include the last point exactly
  const last = coords[coords.length - 1]
  const lx = offsetX + (last[0] - minLng) * scale
  const ly = offsetY + (maxLat - last[1]) * scale
  points.push(`${lx.toFixed(1)},${ly.toFixed(1)}`)

  const polyline = `<polyline fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" points="${points.join(' ')}"/>`
  // Soft glow under the polyline for visual lift
  const glow = `<polyline fill="none" stroke="${stroke}" stroke-opacity="0.35" stroke-width="${sw * 3}" stroke-linecap="round" stroke-linejoin="round" points="${points.join(' ')}" filter="url(#b)"/>`
  const filter = `<filter id="b"><feGaussianBlur stdDeviation="2"/></filter>`

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/><defs>${filter}</defs>${glow}${polyline}</svg>`
  return svgToDataUrl(svg)
}

function svgToDataUrl(svg: string): string {
  // base64 keeps it safe across IndexedDB/storage and avoids URL-encoding bugs
  // with hex colors and whatnot.
  const b64 = typeof btoa === 'function'
    ? btoa(unescape(encodeURIComponent(svg)))
    : Buffer.from(svg, 'utf8').toString('base64')
  return `data:image/svg+xml;base64,${b64}`
}

/**
 * Downscale a captured PNG/JPEG dataURL to a thumbnail-sized version
 * (default ~320px wide). Used after a successful export so the history grid
 * can show the actual rendered card.
 */
export async function downscaleDataUrl(dataUrl: string, maxWidth = 320): Promise<string> {
  const img = await loadImage(dataUrl)
  const ratio = img.height / img.width
  const w = Math.min(maxWidth, img.width)
  const h = Math.round(w * ratio)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.85)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}
