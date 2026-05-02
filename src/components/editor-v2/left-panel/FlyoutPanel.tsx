import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../../../store'
import { STYLE_PRESETS, STYLE_PRESET_ORDER } from '../../../templates/presets'
import { TEMPLATES, TEMPLATE_ORDER } from '../../../templates/templates'
import { MULTI_TEMPLATES } from '../../../templates/multiTemplates'
import type { StylePresetId, TemplateId } from '../../../templates/types'
import type { MultiLayoutTemplate } from '../../../types/activitySet'
import { PRO_ONLY_MAP_STYLES, PRO_ONLY_PRESETS } from '../../../lib/permissions'
import { ProGate } from '../../auth/ProGate'
import { MAP_STYLE_ORDER, MapStyleThumb, SHORT_MAP_STYLE_NAMES } from './MapStyleSection'

const PRESET_FILTERS = ['All', 'Dark', 'Light', 'Photo', 'Bold'] as const
const MAP_FILTERS = ['All', 'Dark', 'Light', 'Topo', 'Print', 'Custom'] as const
const MULTI_LAYOUT_ORDER: MultiLayoutTemplate[] = [
  'unified_canvas',
  'map_dominant',
  'split_magazine',
  'stats_hero',
  'grid_atlas',
  'timeline_ribbon',
]

export function FlyoutPanel() {
  const flyoutPanel = useStore((s) => s.flyoutPanel)
  const setFlyoutPanel = useStore((s) => s.setFlyoutPanel)
  const flyoutHotzone = useStore((s) => s.flyoutHotzone)
  const setFlyoutHotzone = useStore((s) => s.setFlyoutHotzone)
  const editorMode = useStore((s) => s.editorMode)
  const uploadMode = useStore((s) => s.uploadMode)
  const canvasPreset = useStore((s) => s.canvasSize.preset)

  const stylePresetId = useStore((s) => s.stylePresetId)
  const setStylePreset = useStore((s) => s.setStylePreset)
  const mapStyle = useStore((s) => s.mapStyle)
  const setMapStyle = useStore((s) => s.setMapStyle)
  const templateId = useStore((s) => s.templateId)
  const setTemplate = useStore((s) => s.setTemplate)
  const layoutTemplate = useStore((s) => s.layoutTemplate)
  const setLayoutTemplate = useStore((s) => s.setLayoutTemplate)

  const [presetFilter, setPresetFilter] = useState<(typeof PRESET_FILTERS)[number]>('All')
  const [mapFilter, setMapFilter] = useState<(typeof MAP_FILTERS)[number]>('All')

  const presetIds = useMemo(
    () =>
      STYLE_PRESET_ORDER.filter((id) => {
        const preset = STYLE_PRESETS[id]
        if (preset.editorMode && preset.editorMode !== editorMode) return false
        if (presetFilter === 'All') return true
        if (presetFilter === 'Photo') return preset.editorMode === 'photo'
        if (presetFilter === 'Light') {
          return ['paper', 'decimal', 'white-minimal', 'coral-editorial', 'violet-pulse'].includes(id)
        }
        if (presetFilter === 'Bold') return ['neon', 'sunrise', 'blueprint-grid', 'oxide-night'].includes(id)
        return ['midnight', 'forest', 'moonlight', 'photo-neon', 'photo-warm', 'photo-clean'].includes(id)
      }),
    [editorMode, presetFilter],
  )

  const mapStyleIds = useMemo(
    () =>
      MAP_STYLE_ORDER.filter((id) => {
        if (mapFilter === 'All') return true
        if (mapFilter === 'Dark') {
          return ['noir', 'dark-matter', 'blackprint', 'copper-oxide', 'neon', 'cyber-lime', 'moonlight'].includes(id)
        }
        if (mapFilter === 'Light') {
          return ['monochrome', 'whiteprint', 'coral', 'icy-violet', 'pistachio', 'tea-house', 'decimal'].includes(id)
        }
        if (mapFilter === 'Topo') return ['outdoors', 'blueprint', 'odyssey'].includes(id)
        if (mapFilter === 'Print') return ['blueprint', 'whiteprint', 'blackprint'].includes(id)
        return ['blackprint', 'copper-oxide', 'coral', 'cyber-lime', 'icy-violet', 'neon', 'pistachio', 'tea-house'].includes(id)
      }),
    [mapFilter],
  )

  useEffect(() => {
    if (!flyoutPanel) return
    if (flyoutHotzone) return
    const t = setTimeout(() => setFlyoutPanel(null), 140)
    return () => clearTimeout(t)
  }, [flyoutHotzone, flyoutPanel, setFlyoutPanel])

  const isOpen = flyoutPanel !== null
  if (!isOpen) return null

  return (
    <div className="absolute inset-0 z-50 pointer-events-none">
      <button
        className="absolute inset-0 bg-black/22 pointer-events-auto"
        onClick={() => {
          setFlyoutHotzone(false)
          setFlyoutPanel(null)
        }}
        aria-label="Close flyout"
      />

      <div
        className="absolute top-0 left-0 h-full border-r border-white/5 bg-surface-container-low/95 backdrop-blur-xl shadow-2xl pointer-events-auto"
        style={{ width: '33.3333%' }}
        onMouseEnter={() => setFlyoutHotzone(true)}
        onMouseLeave={() => setFlyoutHotzone(false)}
      >
        {flyoutPanel === 'presets' && (
          <div className="h-full flex flex-col">
            <FlyoutHeader title="Style Presets" onClose={() => setFlyoutPanel(null)} />
            <PillFilter
              options={PRESET_FILTERS}
              value={presetFilter}
              onChange={(v) => setPresetFilter(v as (typeof PRESET_FILTERS)[number])}
            />
            <div className="px-4 pb-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                {presetIds.map((id) => {
                  const preset = STYLE_PRESETS[id]
                  const isSelected = stylePresetId === id
                  const card = (
                    <button
                      key={id}
                      onClick={() => {
                        setStylePreset(id as StylePresetId)
                        setFlyoutPanel(null)
                      }}
                      className={`w-full block rounded-xl overflow-hidden border text-left transition-all ${
                        isSelected ? 'ring-2 ring-primary border-primary/50' : 'border-white/10 hover:border-white/25'
                      }`}
                      title={preset.description}
                    >
                      <div
                        className="aspect-square relative"
                        style={{
                          background:
                            preset.background.type === 'gradient'
                              ? `linear-gradient(135deg, ${preset.background.gradientColors[0]}, ${preset.background.gradientColors[1]})`
                              : preset.background.solidColor,
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                        <svg className="absolute inset-0 w-full h-full opacity-75" viewBox="0 0 100 100" preserveAspectRatio="none">
                          <polyline
                            points="8,78 20,70 34,66 48,60 62,54 74,42 84,28 92,16"
                            fill="none"
                            stroke={preset.trail.color}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                          <span className="w-8 h-[3px] rounded-full shrink-0" style={{ backgroundColor: preset.trail.color }} />
                          <span className="text-[9px] font-headline font-bold uppercase tracking-wider text-white/95 truncate">
                            {preset.name}
                          </span>
                        </div>
                        <div className="absolute left-3 bottom-3 text-[8px] font-headline uppercase tracking-wider text-white/80">
                          {preset.layoutHint ? `layout · ${preset.layoutHint}` : preset.id}
                        </div>
                      </div>
                      <div className="px-3 py-2 bg-surface-container-high">
                        <p className="text-[9px] font-headline text-on-surface-variant line-clamp-2">
                          {preset.description}
                        </p>
                      </div>
                    </button>
                  )
                  if (!PRO_ONLY_PRESETS.includes(id as StylePresetId)) return card
                  return (
                    <ProGate key={`flyout-preset-${id}`} feature="allowedPresets" value={id}>
                      <div className="w-full">{card}</div>
                    </ProGate>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {flyoutPanel === 'mapStyles' && (
          <div className="h-full flex flex-col">
            <FlyoutHeader title="Map Styles" onClose={() => setFlyoutPanel(null)} />
            <PillFilter
              options={MAP_FILTERS}
              value={mapFilter}
              onChange={(v) => setMapFilter(v as (typeof MAP_FILTERS)[number])}
            />
            <div className="px-4 pb-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                {mapStyleIds.map((id) => {
                  const isSelected = mapStyle === id
                  const card = (
                    <button
                      key={id}
                      onClick={() => {
                        setMapStyle(id)
                        setFlyoutPanel(null)
                      }}
                      className={`w-full block rounded-xl overflow-hidden border text-left transition-all ${
                        isSelected ? 'ring-2 ring-primary border-primary/50' : 'border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="aspect-square bg-surface-container-high relative">
                        <MapStyleThumb styleId={id} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                        <div className="absolute left-3 bottom-3 text-[11px] font-headline font-bold uppercase tracking-wider text-white/95">
                          {SHORT_MAP_STYLE_NAMES[id]}
                        </div>
                      </div>
                    </button>
                  )
                  if (!PRO_ONLY_MAP_STYLES.includes(id)) return card
                  return (
                    <ProGate key={`flyout-map-${id}`} feature="allowedMapStyles" value={id}>
                      <div className="w-full">{card}</div>
                    </ProGate>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {flyoutPanel === 'layouts' && (
          <div className="h-full flex flex-col">
            <FlyoutHeader title="Layout Templates" onClose={() => setFlyoutPanel(null)} />
            <div className="px-4 pb-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                {uploadMode === 'multi'
                  ? MULTI_LAYOUT_ORDER.map((id) => {
                      const tmpl = MULTI_TEMPLATES[id]
                      const isSelected = layoutTemplate === id
                      const disabled = tmpl.disabledPresets?.includes(canvasPreset) ?? false
                      const slots = tmpl.layouts['3:4'].slots
                      return (
                        <button
                          key={id}
                          disabled={disabled}
                          onClick={() => {
                            setLayoutTemplate(id)
                            setFlyoutPanel(null)
                          }}
                          className={`w-full block rounded-xl border p-2 text-left transition-all ${
                            disabled
                              ? 'opacity-35 cursor-not-allowed border-white/10'
                              : isSelected
                                ? 'bg-primary/10 border-primary ring-1 ring-primary'
                                : 'border-white/10 hover:border-white/25'
                          }`}
                        >
                          <LayoutMock slots={slots} layoutId={id} multi />
                          <p className="mt-2 text-[10px] font-headline font-bold text-on-surface uppercase tracking-wide truncate">
                            {tmpl.name}
                          </p>
                          <p className="text-[9px] font-headline text-on-surface-variant line-clamp-2">
                            {tmpl.description}
                          </p>
                        </button>
                      )
                    })
                  : TEMPLATE_ORDER.map((id) => {
                      const tmpl = TEMPLATES[id as TemplateId]
                      const isSelected = templateId === id
                      const slots = tmpl.layouts['3:4'].slots
                      return (
                        <button
                          key={id}
                          onClick={() => {
                            setTemplate(id as TemplateId)
                            setFlyoutPanel(null)
                          }}
                          className={`w-full block rounded-xl border p-2 text-left transition-all ${
                            isSelected
                              ? 'bg-primary/10 border-primary ring-1 ring-primary'
                              : 'border-white/10 hover:border-white/25'
                          }`}
                        >
                          <LayoutMock slots={slots} layoutId={id as TemplateId} />
                          <p className="mt-2 text-[10px] font-headline font-bold text-on-surface uppercase tracking-wide truncate">
                            {tmpl.name}
                          </p>
                          <p className="text-[9px] font-headline text-on-surface-variant line-clamp-2">
                            {tmpl.description}
                          </p>
                        </button>
                      )
                    })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function FlyoutHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
      <h3 className="font-headline text-xs font-bold uppercase tracking-widest text-primary">{title}</h3>
      <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface">
        <span className="material-symbols-outlined text-base">close</span>
      </button>
    </div>
  )
}

function PillFilter({
  options,
  value,
  onChange,
}: {
  options: readonly string[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-1 px-4 pb-2 pt-2">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`px-2 py-0.5 text-[9px] font-headline font-bold uppercase tracking-wider rounded-full transition-colors ${
            value === opt ? 'bg-primary/10 text-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

function LayoutMock({
  slots,
  layoutId,
  multi = false,
}: {
  slots: Array<{ role: string; rect: { x: number; y: number; w: number; h: number } }>
  layoutId: string
  multi?: boolean
}) {
  if (multi && layoutId === 'grid_atlas') {
    return (
      <div className="aspect-[3/4] rounded-lg border border-white/10 bg-surface-container-highest/40 p-2 relative overflow-hidden">
        <div className="h-[10%] rounded-sm bg-primary/25 border border-primary/20 mb-1" />
        <div className="h-[8%] rounded-sm bg-[#00FF88]/18 border border-[#00FF88]/20 mb-2" />
        <div className="grid grid-cols-3 gap-1 h-[70%]">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="rounded-sm bg-white/10 border border-white/10" />
          ))}
        </div>
      </div>
    )
  }
  if (multi && layoutId === 'timeline_ribbon') {
    return (
      <div className="aspect-[3/4] rounded-lg border border-white/10 bg-surface-container-highest/40 p-2 relative overflow-hidden">
        <div className="h-[10%] rounded-sm bg-primary/25 border border-primary/20 mb-1" />
        <div className="h-[8%] rounded-sm bg-[#00FF88]/18 border border-[#00FF88]/20 mb-2" />
        <div className="h-[12%] rounded-sm bg-white/10 border border-white/10 mb-2" />
        <div className="h-[34%] rounded-sm bg-white/8 border border-white/10 mb-2" />
        <div className="h-[24%] rounded-sm bg-white/7 border border-white/10" />
      </div>
    )
  }
  return (
    <div className="aspect-[3/4] rounded-lg border border-white/10 bg-surface-container-highest/40 p-1 relative overflow-hidden">
      {slots.map((slot, idx) => (
        <div
          key={`${slot.role}-${idx}`}
          className={`absolute rounded-sm border border-white/10 ${
            slot.role === 'map'
              ? 'bg-white/8'
              : slot.role === 'hero'
                ? 'bg-primary/20'
                : slot.role === 'secondary'
                  ? 'bg-[#00FF88]/15'
                  : 'bg-white/12'
          }`}
          style={{
            left: `${slot.rect.x * 100}%`,
            top: `${slot.rect.y * 100}%`,
            width: `${slot.rect.w * 100}%`,
            height: `${slot.rect.h * 100}%`,
          }}
        />
      ))}
    </div>
  )
}
