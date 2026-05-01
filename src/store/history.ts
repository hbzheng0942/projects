import type { MapStyleId, TrailStyle, BackgroundConfig, WidgetPosition } from '../types/canvas'
import type { TemplateId, StylePresetId } from '../templates/types'
import type { WidgetType } from '../types/canvas'

export interface DesignSnapshot {
  mapStyle: MapStyleId
  trailStyle: TrailStyle
  background: BackgroundConfig
  templateId: TemplateId
  slotAssignments: Record<string, WidgetType | null>
  stylePresetId: StylePresetId
  slotOverrides: Record<string, Partial<WidgetPosition>>
  hiddenSlotIds: string[]
}

const MAX_HISTORY = 30

export function createHistoryState() {
  return {
    _history: [] as DesignSnapshot[],
    _historyIndex: -1,
    canUndo: false,
    canRedo: false,
  }
}

export function pushSnapshot(
  history: DesignSnapshot[],
  index: number,
  snapshot: DesignSnapshot,
): { _history: DesignSnapshot[]; _historyIndex: number; canUndo: boolean; canRedo: boolean } {
  // Discard any forward history when a new action is taken
  const trimmed = history.slice(0, index + 1)
  const next = [...trimmed, snapshot].slice(-MAX_HISTORY)
  const nextIndex = next.length - 1
  return {
    _history: next,
    _historyIndex: nextIndex,
    canUndo: nextIndex > 0,
    canRedo: false,
  }
}

export function undoSnapshot(
  history: DesignSnapshot[],
  index: number,
): { snapshot: DesignSnapshot | null; _historyIndex: number; canUndo: boolean; canRedo: boolean } {
  if (index <= 0) return { snapshot: null, _historyIndex: index, canUndo: false, canRedo: index < history.length - 1 }
  const nextIndex = index - 1
  return {
    snapshot: history[nextIndex],
    _historyIndex: nextIndex,
    canUndo: nextIndex > 0,
    canRedo: true,
  }
}

export function redoSnapshot(
  history: DesignSnapshot[],
  index: number,
): { snapshot: DesignSnapshot | null; _historyIndex: number; canUndo: boolean; canRedo: boolean } {
  if (index >= history.length - 1) return { snapshot: null, _historyIndex: index, canUndo: index > 0, canRedo: false }
  const nextIndex = index + 1
  return {
    snapshot: history[nextIndex],
    _historyIndex: nextIndex,
    canUndo: true,
    canRedo: nextIndex < history.length - 1,
  }
}
