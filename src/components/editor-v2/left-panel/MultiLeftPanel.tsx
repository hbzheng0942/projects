import { useMemo } from 'react'
import { useStore } from '../../../store'
import { ActivitySetSidebar } from './ActivitySetSidebar'
import { MapStyleSection } from './MapStyleSection'
import { BackgroundSection } from './BackgroundSection'
import { STYLE_PRESETS, STYLE_PRESET_ORDER } from '../../../templates/presets'
import type { StylePresetId } from '../../../templates/types'
import {
  MULTI_TEMPLATES,
  MULTI_TEMPLATE_ORDER,
  coerceMultiTemplateForEditorMode,
  isMultiTemplateAvailableInMode,
} from '../../../templates/multiTemplates'
import { ProGate } from '../../auth/ProGate'
import { PRO_ONLY_PRESETS } from '../../../lib/permissions'
import { PresetArtwork } from './PresetArtwork'
import { getPresetThumbnailBackground } from '../../../templates/presetThumbnailBackground'
import { resolveStylePreset } from '../../../templates/resolveStylePreset'

export function MultiLeftPanel() {
  const activitySet = useStore((s) => s.activitySet)
  const editorMode = useStore((s) => s.editorMode)
  const stylePresetId = useStore((s) => s.stylePresetId)
  const mapStyle = useStore((s) => s.mapStyle)
  const trailStyle = useStore((s) => s.trailStyle)
  const background = useStore((s) => s.background)
  const fontColor = useStore((s) => s.fontColor)
  const trailColorMode = useStore((s) => s.trailColorMode)
  const setStylePreset = useStore((s) => s.setStylePreset)
  const splitPanelAuto = useStore((s) => s.splitPanelAuto)
  const layoutTemplate = useStore((s) => s.layoutTemplate)
  const setLayoutTemplate = useStore((s) => s.setLayoutTemplate)
  const advancedMode = useStore((s) => s.advancedMode)
  const setAdvancedMode = useStore((s) => s.setAdvancedMode)
  const clearSlotOverrides = useStore((s) => s.clearSlotOverrides)
  const restoreSlots = useStore((s) => s.restoreSlots)
  const canvasPreset = useStore((s) => s.canvasSize.preset)
  const setFlyoutPanel = useStore((s) => s.setFlyoutPanel)
  const setFlyoutHotzone = useStore((s) => s.setFlyoutHotzone)

  const activeCount = activitySet?.activeIds.length ?? 0
  const showDensityWarning =
    editorMode === 'photo' && activeCount > 20 && layoutTemplate === 'unified_canvas'

  const presetModified = useMemo(() => {
    const rawPreset = STYLE_PRESETS[stylePresetId]
    if (!rawPreset) return false
    const preset = resolveStylePreset(rawPreset, 'multi')
    const bgChanged = editorMode === 'photo'
      ? (
          background.adjustments.brightness !== preset.background.adjustments.brightness ||
          background.adjustments.contrast !== preset.background.adjustments.contrast ||
          background.adjustments.blur !== preset.background.adjustments.blur ||
          (background.vignette ?? 0) !== (preset.background.vignette ?? 0)
        )
      : (
          background.type !== preset.background.type ||
          background.solidColor !== preset.background.solidColor ||
          background.gradientColors[0] !== preset.background.gradientColors[0] ||
          background.gradientColors[1] !== preset.background.gradientColors[1]
        )
    const presetLayout = rawPreset.multiLayoutHint
      ? coerceMultiTemplateForEditorMode(rawPreset.multiLayoutHint, editorMode)
      : layoutTemplate
    return (
      mapStyle !== preset.mapStyle ||
      trailStyle.color !== preset.trail.color ||
      trailStyle.thickness !== preset.trail.thickness ||
      trailStyle.glowIntensity !== preset.trail.glowIntensity ||
      (fontColor ?? null) !== (preset.fontColor ?? null) ||
      layoutTemplate !== presetLayout ||
      (preset.trailColorMode ? trailColorMode !== preset.trailColorMode : false) ||
      bgChanged
    )
  }, [background, editorMode, fontColor, layoutTemplate, mapStyle, stylePresetId, trailColorMode, trailStyle])

  const presetIds = STYLE_PRESET_ORDER.filter((id) => {
    const p = STYLE_PRESETS[id as StylePresetId]
    return !p.editorMode || p.editorMode === editorMode
  })
  const visibleTemplateIds = MULTI_TEMPLATE_ORDER.filter((id) => isMultiTemplateAvailableInMode(id, editorMode))

  return (
    <aside className="h-full w-[260px] border-r border-white/5 bg-surface-container-low/80 backdrop-blur-xl px-3 py-4 overflow-y-auto space-y-4">
      {splitPanelAuto && (
        <div className="flex gap-2 px-2.5 py-2 rounded-md bg-tertiary/15 border border-tertiary/30 text-[10px] font-headline text-tertiary leading-snug">
          <span className="material-symbols-outlined text-[14px] shrink-0">grid_view</span>
          <span>Activities span over 800 km. Split-panel applied.</span>
        </div>
      )}

      {showDensityWarning && (
        <div className="flex gap-2 px-2.5 py-2 rounded-md bg-warning/15 border border-warning/30 text-[10px] font-headline text-on-surface leading-snug">
          <span className="material-symbols-outlined text-[14px] shrink-0">info</span>
          <span>{activeCount} trails active. Try Grid Atlas for clarity.</span>
        </div>
      )}

      <section className="px-1 py-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-headline text-[12px] font-bold text-on-surface whitespace-nowrap">
              Advanced Mode
            </p>
            <p className="text-[9px] text-on-surface-variant font-headline whitespace-nowrap">
              Drag &amp; resize individual slots
            </p>
          </div>
          <div className="ml-auto shrink-0 w-10 h-5">
            <ProGate feature="canUseAdvancedMode">
              <button
                onClick={() => setAdvancedMode(!advancedMode)}
                className={`relative w-full h-full rounded-full transition-colors ${
                  advancedMode ? 'bg-primary' : 'bg-surface-container-highest'
                }`}
              >
                <div
                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    advancedMode ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </ProGate>
          </div>
        </div>
        {advancedMode && (
          <button
            onClick={() => {
              clearSlotOverrides()
              restoreSlots()
            }}
            className="mt-2 w-full text-[9px] font-headline font-bold text-on-surface-variant hover:text-on-surface border border-white/10 hover:border-white/20 rounded-md py-1 transition-colors uppercase tracking-wider"
          >
            Reset layout
          </button>
        )}
      </section>

      <ActivitySetSidebar />

      {editorMode === 'photo' && (
        <section className="border-t border-white/5 pt-3">
          <BackgroundSection photoMode />
        </section>
      )}

      <section className="border-t border-white/5 pt-3 space-y-2">
        <div className="flex items-center justify-between">
          <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-primary">
            Style Presets
          </label>
          {presetModified && (
            <span className="text-[8px] font-headline font-bold uppercase tracking-wider text-warning">
              Modified
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {presetIds.slice(0, 9).map((id) => {
            const preset = STYLE_PRESETS[id as StylePresetId]
            const resolvedPreset = resolveStylePreset(preset, 'multi')
            const isSelected = stylePresetId === id
            const card = (
              <button
                key={id}
                onClick={() => setStylePreset(id as StylePresetId)}
                title={preset.description}
                className={`relative w-full h-14 rounded-lg overflow-hidden transition-all ${
                  isSelected ? 'ring-2 ring-primary' : 'ring-1 ring-white/5 hover:ring-white/20'
                }`}
                style={{
                  background: getPresetThumbnailBackground(preset),
                }}
              >
                <PresetArtwork preset={preset} uploadMode="multi" className="absolute inset-0 w-full h-full opacity-70" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
                <div className="absolute left-1.5 right-1.5 top-1.5">
                  <span className="block w-8 h-[2px] rounded-full opacity-95" style={{ backgroundColor: resolvedPreset.trail.color }} />
                </div>
                <div className="absolute inset-x-1.5 bottom-1.5">
                  <span className="block text-[8px] font-headline font-bold uppercase tracking-wider text-white/90 truncate">
                    {preset.name}
                  </span>
                </div>
              </button>
            )
            if (!PRO_ONLY_PRESETS.includes(id as StylePresetId)) return card
            return (
              <ProGate key={`multi-preset-pro-${id}`} feature="allowedPresets" value={id}>
                <div className="w-full h-14">{card}</div>
              </ProGate>
            )
          })}
        </div>
        <button
          onClick={() => {
            setFlyoutPanel('presets')
            setFlyoutHotzone(true)
          }}
          onMouseEnter={() => {
            setFlyoutPanel('presets')
            setFlyoutHotzone(true)
          }}
          onMouseLeave={() => setFlyoutHotzone(false)}
          className="w-full py-1.5 text-[9px] font-headline font-bold text-on-surface-variant border border-white/10 rounded-md transition-colors text-center uppercase tracking-wider hover:text-primary hover:border-primary/40"
        >
          See all presets
        </button>
      </section>

      {editorMode === 'map' && (
        <section className="border-t border-white/5 pt-3">
          <MapStyleSection
            inlineCount={9}
            showSeeAll
            onSeeAll={() => {
              setFlyoutPanel('mapStyles')
              setFlyoutHotzone(true)
            }}
            onSeeAllMouseEnter={() => {
              setFlyoutPanel('mapStyles')
              setFlyoutHotzone(true)
            }}
            onSeeAllMouseLeave={() => setFlyoutHotzone(false)}
          />
        </section>
      )}

      <section className="border-t border-white/5 pt-3 space-y-2">
        <label className="font-headline text-[10px] font-bold uppercase tracking-widest text-primary">
          Layout Template
        </label>
        <div className="space-y-1">
          {visibleTemplateIds.slice(0, 3).map((id) => {
            const tmpl = MULTI_TEMPLATES[id]
            const disabled = tmpl.disabledPresets?.includes(canvasPreset) ?? false
            const isSelected = layoutTemplate === id
            return (
              <button
                key={id}
                disabled={disabled}
                onClick={() => setLayoutTemplate(id)}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left transition-all ${
                  disabled
                    ? 'opacity-35 cursor-not-allowed'
                    : isSelected
                      ? 'bg-primary/10 border-l-[3px] border-primary'
                      : 'border-l-[3px] border-transparent hover:bg-white/5'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <p className={`font-headline text-[10px] font-bold truncate ${isSelected ? 'text-primary' : 'text-on-surface'}`}>
                    {tmpl.name}
                  </p>
                  <p className="text-[8px] text-on-surface-variant/70 font-headline truncate">
                    {tmpl.description}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
        <button
          onClick={() => {
            setFlyoutPanel('layouts')
            setFlyoutHotzone(true)
          }}
          onMouseEnter={() => {
            setFlyoutPanel('layouts')
            setFlyoutHotzone(true)
          }}
          onMouseLeave={() => setFlyoutHotzone(false)}
          className="w-full py-1.5 text-[9px] font-headline font-bold text-on-surface-variant border border-white/10 rounded-md transition-colors text-center uppercase tracking-wider hover:text-primary hover:border-primary/40"
        >
          See all layouts
        </button>
      </section>

      {editorMode === 'map' && (
        <section className="border-t border-white/5 pt-3">
          <BackgroundSection mapMode />
        </section>
      )}
    </aside>
  )
}
