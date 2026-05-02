import { TrailStylePanel } from './TrailStylePanel'
import { TypographyPanel } from './TypographyPanel'
import { DataSlotsPanel } from './DataSlotsPanel'
import { CanvasFormatPanel } from './CanvasFormatPanel'

export function RightPanelV2() {
  return (
    <aside className="h-full w-[260px] border-l border-white/5 bg-surface-container-low/80 backdrop-blur-xl px-3 py-4 overflow-y-auto space-y-3">
      <TrailStylePanel />
      <TypographyPanel />
      <DataSlotsPanel />
      <CanvasFormatPanel />
    </aside>
  )
}
