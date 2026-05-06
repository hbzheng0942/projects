import type { TrailSnapStore } from '../../store'
import type {
  MapStyleId,
  TrailStyle,
  BackgroundConfig,
  CanvasSize,
  EditorMode,
} from '../../types/canvas'
import type { TemplateId, StylePresetId } from '../../templates/types'
import type { WidgetPosition, WidgetType } from '../../types/canvas'
import type { MultiWidgetType } from '../multiWidgetValue'
import type { MultiLayoutTemplate, TrailColorMode } from '../../types/activitySet'

export interface SerializedDesign {
  mapStyle: MapStyleId
  trailStyle: TrailStyle
  background: BackgroundConfig
  templateId: TemplateId
  slotAssignments: Record<string, WidgetType | null>
  stylePresetId: StylePresetId
  slotOverrides: Record<string, Partial<WidgetPosition>>
  canvasSize: CanvasSize
  fontColor: string | null
  mapOpacity: number
  kmMarkers: boolean
  gradientEncoding: 'none' | 'speed' | 'elevation' | 'heartRate'
  editorMode: EditorMode
}

export function serializeDesign(s: TrailSnapStore): SerializedDesign {
  return {
    mapStyle: s.mapStyle,
    trailStyle: { ...s.trailStyle },
    background: { ...s.background },
    templateId: s.templateId,
    slotAssignments: { ...s.slotAssignments },
    stylePresetId: s.stylePresetId,
    slotOverrides: { ...s.slotOverrides },
    canvasSize: { ...s.canvasSize },
    fontColor: s.fontColor,
    mapOpacity: s.mapOpacity,
    kmMarkers: s.kmMarkers,
    gradientEncoding: s.gradientEncoding,
    editorMode: s.editorMode,
  }
}

export interface SerializedMultiDesign {
  mapStyle: MapStyleId
  trailStyle: TrailStyle
  background: BackgroundConfig
  layoutTemplate: MultiLayoutTemplate
  multiSlotAssignments: Record<string, MultiWidgetType | null>
  stylePresetId: StylePresetId
  canvasSize: CanvasSize
  fontColor: string | null
  mapOpacity: number
  trailColorMode: TrailColorMode
  editorMode: EditorMode
  showActivityMeta?: boolean
}

export function serializeMultiDesign(s: TrailSnapStore): SerializedMultiDesign {
  return {
    mapStyle: s.mapStyle,
    trailStyle: { ...s.trailStyle },
    background: { ...s.background },
    layoutTemplate: s.layoutTemplate,
    multiSlotAssignments: { ...s.multiSlotAssignments },
    stylePresetId: s.stylePresetId,
    canvasSize: { ...s.canvasSize },
    fontColor: s.fontColor,
    mapOpacity: s.mapOpacity,
    trailColorMode: s.trailColorMode,
    editorMode: s.editorMode,
    showActivityMeta: s.showActivityMeta,
  }
}

/** Downscale a dataURL to a max edge size, returning a JPEG dataURL. */
export async function downscaleDataUrl(dataUrl: string, maxEdge: number, quality = 0.85): Promise<string> {
  const img = await loadImage(dataUrl)
  const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height))
  const w = Math.round(img.width * ratio)
  const h = Math.round(img.height * ratio)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', quality)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/** SHA-256 of a File's bytes, hex-encoded. */
export async function hashFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buf)
  const bytes = Array.from(new Uint8Array(digest))
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Convert a dataURL into a Blob (for Supabase Storage uploads). */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, b64] = dataUrl.split(',')
  const mime = /data:([^;]+)/.exec(header)?.[1] ?? 'application/octet-stream'
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}
