import { useStore } from '../../../store'
import { TEMPLATES, TEMPLATE_ORDER } from '../../../templates/templates'
import { STYLE_PRESETS, STYLE_PRESET_ORDER } from '../../../templates/presets'
import { MapStyleSection } from './MapStyleSection'
import { TrailStyleSection } from './TrailStyleSection'
import { BackgroundSection } from './BackgroundSection'
import type { TemplateId } from '../../../templates/types'
import type { StylePresetId } from '../../../templates/types'

export function LeftPanelV2() {
  const templateId = useStore((s) => s.templateId)
  const stylePresetId = useStore((s) => s.stylePresetId)
  const advancedMode = useStore((s) => s.advancedMode)
  const editorMode = useStore((s) => s.editorMode)
  const setTemplate = useStore((s) => s.setTemplate)
  const setStylePreset = useStore((s) => s.setStylePreset)
  const setAdvancedMode = useStore((s) => s.setAdvancedMode)
  const clearSlotOverrides = useStore((s) => s.clearSlotOverrides)
  const restoreSlots = useStore((s) => s.restoreSlots)

  return (
    <aside className="h-full w-[280px] border-r border-white/5 bg-surface-container-low/80 backdrop-blur-xl flex flex-col py-6 px-4 gap-y-6 overflow-y-auto">
      <header>
        <h2 className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
          Design
        </h2>
        <p className="text-[10px] text-on-surface-variant font-headline">Card style & layout</p>
      </header>

      {/* Advanced Mode */}
      <section className="space-y-1 border-t border-white/5 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-headline text-[11px] font-bold text-on-surface">Advanced Mode</p>
            <p className="text-[9px] text-on-surface-variant font-headline">Drag & resize individual slots</p>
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

      {editorMode === 'photo' && <BackgroundSection photoMode />}

      {/* Style Presets */}
      <section className="space-y-2">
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
                style={{ background: preset.background.type === 'gradient'
                  ? `linear-gradient(135deg, ${preset.background.gradientColors[0]}, ${preset.background.gradientColors[1]})`
                  : preset.background.solidColor
                }}
              >
                <div
                  className="absolute bottom-1.5 left-0 right-0 flex flex-col items-center gap-0.5"
                  style={{ color: preset.typography.primaryColor }}
                >
                  <div className="w-8 h-0.5 rounded-full opacity-80" style={{ backgroundColor: preset.trail.color }} />
                  <span className="text-[8px] font-headline font-bold uppercase tracking-wider opacity-90">
                    {preset.name}
                  </span>
                </div>
                {isSelected && (
                  <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-primary rounded-sm flex items-center justify-center">
                    <span className="material-symbols-outlined text-on-primary text-[10px]">check</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
        </div>
      </section>

      {/* Templates */}
      <section className="space-y-3">
        <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
          Layout Template
        </label>
        <div className="space-y-1 max-h-[125px] overflow-y-auto pr-0.5">
          {TEMPLATE_ORDER.map((id) => {
            const tmpl = TEMPLATES[id as TemplateId]
            const isSelected = templateId === id
            return (
              <button
                key={id}
                onClick={() => setTemplate(id as TemplateId)}
                className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-left transition-all ${
                  isSelected
                    ? 'bg-primary/10 border-l-[3px] border-primary'
                    : 'border-l-[3px] border-transparent hover:bg-white/5'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <p className={`font-headline text-[11px] font-bold truncate ${isSelected ? 'text-primary' : 'text-on-surface'}`}>
                    {tmpl.name}
                  </p>
                  <p className="text-[9px] text-on-surface-variant/70 font-headline truncate">
                    {tmpl.description}
                  </p>
                </div>
                {isSelected && (
                  <span className="material-symbols-outlined text-primary text-sm shrink-0">check_circle</span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {editorMode === 'map' && <MapStyleSection />}
      <TrailStyleSection />
      {editorMode === 'map' && <BackgroundSection mapMode />}
    </aside>
  )
}
