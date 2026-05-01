import { useStore } from '../../../store'
import { ActivitySetSidebar } from './ActivitySetSidebar'
import { TrailColorModeControl } from './TrailColorModeControl'
import { LayoutTemplateSelector } from './LayoutTemplateSelector'
import { TrailStyleSection } from './TrailStyleSection'
import { MapStyleSection } from './MapStyleSection'
import { BackgroundSection } from './BackgroundSection'
import { STYLE_PRESETS, STYLE_PRESET_ORDER } from '../../../templates/presets'
import type { StylePresetId } from '../../../templates/types'

export function MultiLeftPanel() {
  const activitySet = useStore((s) => s.activitySet)
  const editorMode = useStore((s) => s.editorMode)
  const stylePresetId = useStore((s) => s.stylePresetId)
  const setStylePreset = useStore((s) => s.setStylePreset)
  const splitPanelAuto = useStore((s) => s.splitPanelAuto)
  const layoutTemplate = useStore((s) => s.layoutTemplate)
  const advancedMode = useStore((s) => s.advancedMode)
  const setAdvancedMode = useStore((s) => s.setAdvancedMode)
  const clearSlotOverrides = useStore((s) => s.clearSlotOverrides)
  const restoreSlots = useStore((s) => s.restoreSlots)

  const activeCount = activitySet?.activeIds.length ?? 0
  const showDensityWarning =
    editorMode === 'photo' && activeCount > 20 && layoutTemplate === 'unified_canvas'

  return (
    <aside className="h-full w-[280px] border-r border-white/5 bg-surface-container-low/80 backdrop-blur-xl flex flex-col py-6 px-4 gap-y-5 overflow-y-auto">
      <header>
        <h2 className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
          Multi-Activity
        </h2>
        <p className="text-[10px] text-on-surface-variant font-headline">
          {activitySet?.activities.length ?? 0} activities loaded
        </p>
      </header>

      {splitPanelAuto && (
        <div className="flex gap-2 px-2.5 py-2 rounded-md bg-tertiary/15 border border-tertiary/30 text-[10px] font-headline text-tertiary leading-snug">
          <span className="material-symbols-outlined text-[14px] shrink-0">grid_view</span>
          <span>Activities span &gt;800 km — split-panel layout applied.</span>
        </div>
      )}

      {showDensityWarning && (
        <div className="flex gap-2 px-2.5 py-2 rounded-md bg-warning/15 border border-warning/30 text-[10px] font-headline text-on-surface leading-snug">
          <span className="material-symbols-outlined text-[14px] shrink-0">info</span>
          <span>
            {activeCount} trails active. Consider <b>Grid Atlas</b> for clarity.
          </span>
        </div>
      )}

      {/* Advanced Mode — drag & resize slots (mirrors single-activity) */}
      <section className="space-y-1 border-t border-white/5 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-headline text-[11px] font-bold text-on-surface">Advanced Mode</p>
            <p className="text-[9px] text-on-surface-variant font-headline">
              Drag & resize every slot
            </p>
          </div>
          <button
            onClick={() => setAdvancedMode(!advancedMode)}
            className={`relative w-10 h-5 rounded-full transition-colors ${
              advancedMode ? 'bg-primary' : 'bg-surface-container-highest'
            }`}
          >
            <div
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                advancedMode ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
        {advancedMode && (
          <button
            onClick={() => { clearSlotOverrides(); restoreSlots() }}
            className="w-full text-[10px] font-headline font-bold text-on-surface-variant hover:text-on-surface border border-white/10 hover:border-white/20 rounded-md py-1.5 transition-colors"
          >
            Reset Layout
          </button>
        )}
      </section>

      <ActivitySetSidebar />
      
      {editorMode === 'photo' && <BackgroundSection photoMode />}

      <LayoutTemplateSelector />

      <TrailColorModeControl />

      {/* Style Presets — reuse single-flow control */}
      <section className="space-y-3">
        <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
          Style Preset
        </label>
        <div className="max-h-[90px] overflow-y-auto">
        <div className="grid grid-cols-3 gap-2">
          {STYLE_PRESET_ORDER.filter((id) => {
            const p = STYLE_PRESETS[id as StylePresetId]
            return !p.editorMode || p.editorMode === editorMode
          }).map((id) => {
            const preset = STYLE_PRESETS[id as StylePresetId]
            const isSelected = stylePresetId === id
            return (
              <button
                key={id}
                onClick={() => setStylePreset(id as StylePresetId)}
                title={preset.description}
                className={`relative h-10 rounded-lg overflow-hidden transition-all ${
                  isSelected ? 'ring-2 ring-primary' : 'ring-1 ring-white/5 hover:ring-white/20'
                }`}
                style={{
                  background:
                    preset.background.type === 'gradient'
                      ? `linear-gradient(135deg, ${preset.background.gradientColors[0]}, ${preset.background.gradientColors[1]})`
                      : preset.background.solidColor,
                }}
              >
                <div
                  className="absolute bottom-1.5 left-0 right-0 flex flex-col items-center gap-0.5"
                  style={{ color: preset.typography.primaryColor }}
                >
                  <div
                    className="w-8 h-0.5 rounded-full opacity-80"
                    style={{ backgroundColor: preset.trail.color }}
                  />
                  <span className="text-[8px] font-headline font-bold uppercase tracking-wider opacity-90">
                    {preset.name}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
        </div>
      </section>

      {editorMode === 'map' && <MapStyleSection />}
      <TrailStyleSection hidePathElements />
      {editorMode === 'map' && <BackgroundSection mapMode />}
    </aside>
  )
}
