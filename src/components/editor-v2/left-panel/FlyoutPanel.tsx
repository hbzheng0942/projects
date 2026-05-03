import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../../../store'
import { STYLE_PRESETS, STYLE_PRESET_ORDER } from '../../../templates/presets'
import { TEMPLATES, TEMPLATE_ORDER } from '../../../templates/templates'
import { MULTI_TEMPLATES, MULTI_TEMPLATE_ORDER } from '../../../templates/multiTemplates'
import type { StylePresetId, TemplateId } from '../../../templates/types'
import { PRO_ONLY_MAP_STYLES, PRO_ONLY_PRESETS } from '../../../lib/permissions'
import { ProGate } from '../../auth/ProGate'
import { MAP_STYLE_ORDER, MapStyleThumb, SHORT_MAP_STYLE_NAMES } from './MapStyleSection'

const PRESET_FILTERS = ['All', 'Dark', 'Light', 'Photo', 'Bold'] as const
const MAP_FILTERS = ['All', 'Dark', 'Light', 'Topo', 'Print', 'Custom'] as const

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
        if (presetFilter === 'Light') return preset.moods?.includes('light') ?? false
        if (presetFilter === 'Bold') return preset.moods?.includes('bold') ?? false
        return preset.moods?.includes('dark') ?? false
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
                  const layoutHint = uploadMode === 'multi' ? preset.multiLayoutHint : preset.layoutHint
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
                        <PresetArt preset={preset} uploadMode={uploadMode} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                        <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                          <span className="w-8 h-[3px] rounded-full shrink-0" style={{ backgroundColor: preset.trail.color }} />
                          <span className="text-[9px] font-headline font-bold uppercase tracking-wider text-white/95 truncate">
                            {preset.name}
                          </span>
                        </div>
                        <div className="absolute left-3 bottom-3 text-[8px] font-headline uppercase tracking-wider text-white/80">
                          {layoutHint ? `layout · ${formatHintLabel(layoutHint)}` : preset.id}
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
                  ? MULTI_TEMPLATE_ORDER.map((id) => {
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
  if (multi) {
    return renderMultiLayoutMock(layoutId, slots)
  }

  return renderSlotMock(slots)
}

function renderSlotMock(slots: Array<{ role: string; rect: { x: number; y: number; w: number; h: number } }>) {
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

function renderMultiLayoutMock(
  layoutId: string,
  slots: Array<{ role: string; rect: { x: number; y: number; w: number; h: number } }>,
) {
  const frame = 'aspect-[3/4] rounded-lg border border-white/10 bg-surface-container-highest/40 p-2 relative overflow-hidden'
  const box = 'absolute rounded-sm border border-white/10 bg-white/9'
  const accent = 'absolute rounded-sm border border-primary/20 bg-primary/25'
  const sub = 'absolute rounded-sm border border-[#00FF88]/20 bg-[#00FF88]/14'

  switch (layoutId) {
    case 'unified_canvas':
    case 'map_dominant':
    case 'split_magazine':
    case 'stats_hero':
      return renderSlotMock(slots)
    case 'grid_atlas':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '8%', top: '6%', width: '84%', height: '10%' }} />
          <div className={sub} style={{ left: '8%', top: '18%', width: '84%', height: '6%' }} />
          <div className="absolute left-[8%] right-[8%] top-[28%] bottom-[10%] grid grid-cols-3 gap-1">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="rounded-sm border border-white/10 bg-white/9" />
            ))}
          </div>
        </div>
      )
    case 'atlas_wall':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '32%', top: '6%', width: '36%', height: '10%' }} />
          <div className={sub} style={{ left: '34%', top: '18%', width: '14%', height: '5%' }} />
          <div className={sub} style={{ left: '52%', top: '18%', width: '14%', height: '5%' }} />
          <div className="absolute left-[8%] right-[8%] top-[28%] bottom-[10%] grid grid-cols-3 gap-1">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="rounded-sm border border-white/10 bg-white/9" />
            ))}
          </div>
        </div>
      )
    case 'timeline_ribbon':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '8%', top: '6%', width: '50%', height: '9%' }} />
          <div className={sub} style={{ left: '64%', top: '8%', width: '28%', height: '5%' }} />
          <div className={sub} style={{ left: '64%', top: '15%', width: '28%', height: '5%' }} />
          <div className="absolute left-[8%] right-[8%] top-[30%] h-[18%] flex gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="flex-1 rounded-sm border border-white/10 bg-white/8" />
            ))}
          </div>
          <div className={`${box}`} style={{ left: '8%', top: '58%', width: '84%', height: '18%' }} />
        </div>
      )
    case 'cinematic_band':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '8%', top: '6%', width: '36%', height: '9%' }} />
          <div className={sub} style={{ left: '74%', top: '7%', width: '18%', height: '5%' }} />
          <div className={sub} style={{ left: '74%', top: '14%', width: '18%', height: '5%' }} />
          <div className="absolute left-[8%] right-[8%] top-[30%] h-[18%] flex gap-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex-1 rounded-sm border border-white/10 bg-white/8" />
            ))}
          </div>
          <div className={sub} style={{ left: '8%', top: '84%', width: '20%', height: '5%' }} />
          <div className={sub} style={{ left: '40%', top: '84%', width: '20%', height: '5%' }} />
          <div className={sub} style={{ left: '72%', top: '84%', width: '20%', height: '5%' }} />
          <div className={`${box}`} style={{ left: '8%', top: '56%', width: '84%', height: '16%' }} />
        </div>
      )
    case 'contour_columns':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '26%', top: '6%', width: '48%', height: '8%' }} />
          <div className={`${box}`} style={{ left: '10%', top: '26%', width: '16%', height: '12%' }} />
          <div className={`${box}`} style={{ left: '10%', top: '42%', width: '16%', height: '12%' }} />
          <div className={`${sub}`} style={{ left: '40%', top: '20%', width: '20%', height: '42%' }} />
          <div className={`${box}`} style={{ right: '10%', top: '30%', width: '16%', height: '12%' }} />
          <div className={`${box}`} style={{ right: '10%', top: '46%', width: '16%', height: '12%' }} />
          <div className={`${accent}`} style={{ left: '24%', top: '74%', width: '52%', height: '9%' }} />
        </div>
      )
    case 'signal_cards':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '8%', top: '6%', width: '34%', height: '10%' }} />
          <div className={sub} style={{ left: '8%', top: '18%', width: '18%', height: '6%' }} />
          <div className={sub} style={{ left: '30%', top: '18%', width: '18%', height: '6%' }} />
          <div className={sub} style={{ left: '74%', top: '18%', width: '18%', height: '6%' }} />
          <div className={`${box}`} style={{ left: '8%', top: '30%', width: '38%', height: '26%' }} />
          <div className={`${box}`} style={{ left: '52%', top: '30%', width: '18%', height: '12%' }} />
          <div className={`${box}`} style={{ right: '8%', top: '30%', width: '18%', height: '12%' }} />
          <div className={`${box}`} style={{ left: '52%', top: '46%', width: '18%', height: '12%' }} />
          <div className={`${box}`} style={{ right: '8%', top: '46%', width: '18%', height: '12%' }} />
          <div className={sub} style={{ left: '8%', top: '66%', width: '84%', height: '8%' }} />
        </div>
      )
    case 'elevation_story':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '8%', top: '6%', width: '26%', height: '10%' }} />
          <div className={sub} style={{ left: '8%', top: '19%', width: '20%', height: '5%' }} />
          <div className={sub} style={{ left: '8%', top: '27%', width: '20%', height: '5%' }} />
          <div className={`${box}`} style={{ left: '8%', top: '40%', width: '24%', height: '14%' }} />
          <div className={`${box}`} style={{ left: '38%', top: '40%', width: '24%', height: '14%' }} />
          <div className={`${box}`} style={{ right: '8%', top: '40%', width: '24%', height: '14%' }} />
          <div className={`${sub}`} style={{ left: '8%', top: '60%', width: '84%', height: '12%' }} />
          <div className={`${box}`} style={{ left: '8%', top: '77%', width: '24%', height: '8%' }} />
          <div className={`${box}`} style={{ left: '38%', top: '77%', width: '24%', height: '8%' }} />
          <div className={`${box}`} style={{ right: '8%', top: '77%', width: '24%', height: '8%' }} />
        </div>
      )
    case 'route_radar':
      return (
        <div className={frame}>
          <div className="absolute left-1/2 top-[48%] h-[42%] w-[42%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/12" />
          <div className={accent} style={{ left: '28%', top: '76%', width: '44%', height: '8%' }} />
          {[
            ['8%', '18%'],
            ['74%', '18%'],
            ['8%', '54%'],
            ['74%', '54%'],
          ].map(([left, top], i) => (
            <div key={i} className={box} style={{ left, top, width: '18%', height: '10%' }} />
          ))}
        </div>
      )
    case 'twin_panorama':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '10%', top: '6%', width: '80%', height: '8%' }} />
          <div className={sub} style={{ left: '10%', top: '16%', width: '26%', height: '5%' }} />
          <div className={sub} style={{ right: '10%', top: '16%', width: '26%', height: '5%' }} />
          <div className={`${box}`} style={{ left: '8%', top: '30%', width: '18%', height: '13%' }} />
          <div className={`${box}`} style={{ left: '28%', top: '30%', width: '18%', height: '13%' }} />
          <div className={`${box}`} style={{ left: '48%', top: '30%', width: '18%', height: '13%' }} />
          <div className={`${box}`} style={{ left: '68%', top: '30%', width: '18%', height: '13%' }} />
          <div className={`${sub}`} style={{ left: '8%', top: '50%', width: '40%', height: '22%' }} />
          <div className={`${sub}`} style={{ right: '8%', top: '50%', width: '40%', height: '22%' }} />
        </div>
      )
    case 'chrono_columns':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '14%', top: '6%', width: '72%', height: '8%' }} />
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className={box}
              style={{
                left: `${10 + i * 21}%`,
                top: i % 2 === 0 ? '26%' : '30%',
                width: '16%',
                height: '18%',
              }}
            />
          ))}
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`b-${i}`}
              className={sub}
              style={{
                left: `${10 + i * 21}%`,
                top: i % 2 === 0 ? '50%' : '46%',
                width: '16%',
                height: '18%',
              }}
            />
          ))}
        </div>
      )
    case 'summit_board':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '18%', top: '8%', width: '46%', height: '10%' }} />
          <div className={`${box}`} style={{ left: '18%', top: '30%', width: '64%', height: '16%' }} />
          <div className={`${sub}`} style={{ left: '8%', top: '52%', width: '26%', height: '13%' }} />
          <div className={`${sub}`} style={{ left: '37%', top: '52%', width: '26%', height: '13%' }} />
          <div className={`${sub}`} style={{ right: '8%', top: '52%', width: '26%', height: '13%' }} />
          <div className={`${box}`} style={{ left: '8%', top: '70%', width: '18%', height: '10%' }} />
          <div className={`${box}`} style={{ left: '31%', top: '70%', width: '18%', height: '10%' }} />
          <div className={`${box}`} style={{ left: '54%', top: '70%', width: '18%', height: '10%' }} />
          <div className={`${box}`} style={{ right: '8%', top: '70%', width: '18%', height: '10%' }} />
        </div>
      )
    case 'ledger_focus':
      return (
        <div className={frame}>
          <div className={accent} style={{ left: '8%', top: '6%', width: '84%', height: '8%' }} />
          <div className={sub} style={{ left: '8%', top: '17%', width: '84%', height: '5%' }} />
          <div className={sub} style={{ left: '8%', top: '24%', width: '84%', height: '5%' }} />
          <div className={sub} style={{ left: '8%', top: '31%', width: '84%', height: '5%' }} />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={box} style={{ left: '8%', top: `${46 + i * 11}%`, width: '84%', height: '8%' }} />
          ))}
        </div>
      )
    default:
      return renderSlotMock(slots)
  }
}

function PresetArt({
  preset,
  uploadMode,
}: {
  preset: (typeof STYLE_PRESETS)[keyof typeof STYLE_PRESETS]
  uploadMode: 'single' | 'multi'
}) {
  const hint = uploadMode === 'multi' ? preset.multiLayoutHint : preset.layoutHint
  const trail = preset.trail.color
  const line = {
    stroke: trail,
    strokeWidth: 2.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  }

  return (
    <svg className="absolute inset-0 w-full h-full opacity-80" viewBox="0 0 100 100" preserveAspectRatio="none">
      {uploadMode === 'multi' && (hint === 'atlas_wall' || hint === 'grid_atlas') && (
        <>
          {Array.from({ length: 9 }).map((_, i) => {
            const col = i % 3
            const row = Math.floor(i / 3)
            return <rect key={i} x={8 + col * 28} y={26 + row * 18} width="20" height="14" rx="2" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
          })}
        </>
      )}
      {uploadMode === 'multi' && (hint === 'cinematic_band' || hint === 'timeline_ribbon') && (
        <>
          {Array.from({ length: 6 }).map((_, i) => (
            <polyline key={i} points={`${8 + i * 15},54 ${12 + i * 15},49 ${17 + i * 15},52 ${21 + i * 15},45`} {...line} />
          ))}
          <path d="M8 82 L20 80 L34 77 L48 72 L62 66 L78 58 L92 52" stroke={trail} strokeWidth="1.8" fill="none" opacity="0.9" />
        </>
      )}
      {uploadMode === 'multi' && hint === 'ledger_focus' && (
        <>
          {Array.from({ length: 5 }).map((_, i) => (
            <rect key={i} x="8" y={34 + i * 10} width="84" height="7" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          ))}
        </>
      )}
      {uploadMode === 'multi' && hint === 'route_radar' && (
        <>
          <circle cx="50" cy="52" r="24" fill="none" stroke="rgba(255,255,255,0.16)" />
          <polyline points="14,28 21,31 18,38 14,28" {...line} />
          <polyline points="78,28 85,31 82,38 78,28" {...line} />
          <polyline points="14,66 21,69 18,76 14,66" {...line} />
          <polyline points="78,66 85,69 82,76 78,66" {...line} />
        </>
      )}
      {uploadMode === 'multi' && hint === 'twin_panorama' && (
        <>
          <rect x="8" y="28" width="84" height="14" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="8" y="50" width="84" height="22" rx="2" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.18)" />
          <path d="M12 61 L24 58 L36 62 L48 56 L62 60 L74 54 L88 58" stroke={trail} strokeWidth="2" fill="none" opacity="0.9" />
        </>
      )}
      {uploadMode === 'multi' && hint === 'contour_columns' && (
        <>
          <polyline points="16,34 20,30 22,38 24,28" {...line} />
          <polyline points="16,54 20,50 22,58 24,48" {...line} />
          <polyline points="76,40 80,36 82,44 84,34" {...line} />
          <polyline points="76,60 80,56 82,64 84,54" {...line} />
          <polyline points="46,24 50,20 54,28 58,18 62,26" {...line} />
        </>
      )}
      {uploadMode === 'multi' && hint === 'signal_cards' && (
        <>
          <rect x="8" y="30" width="38" height="24" rx="2" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.18)" />
          <rect x="54" y="30" width="16" height="11" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="76" y="30" width="16" height="11" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="54" y="45" width="16" height="11" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="76" y="45" width="16" height="11" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
        </>
      )}
      {uploadMode === 'multi' && hint === 'elevation_story' && (
        <>
          <rect x="8" y="28" width="24" height="18" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="38" y="28" width="24" height="18" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="68" y="28" width="24" height="18" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <path d="M8 72 L20 69 L34 66 L48 59 L62 54 L78 49 L92 42" stroke={trail} strokeWidth="2" fill="none" opacity="0.95" />
        </>
      )}
      {uploadMode === 'multi' && hint === 'chrono_columns' && (
        <>
          {Array.from({ length: 4 }).map((_, i) => (
            <rect key={i} x={10 + i * 21} y={28 + (i % 2) * 4} width="16" height="18" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          ))}
          {Array.from({ length: 4 }).map((_, i) => (
            <rect key={`b-${i}`} x={10 + i * 21} y={50 - (i % 2) * 4} width="16" height="18" rx="2" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.18)" />
          ))}
        </>
      )}
      {uploadMode === 'multi' && hint === 'summit_board' && (
        <>
          <rect x="18" y="30" width="64" height="16" rx="2" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.18)" />
          <rect x="8" y="52" width="26" height="12" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="37" y="52" width="26" height="12" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <rect x="66" y="52" width="26" height="12" rx="2" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
        </>
      )}
      {uploadMode === 'multi' && !hint && <polyline points="8,78 20,70 34,66 48,60 62,54 74,42 84,28 92,16" {...line} />}
      {uploadMode === 'single' && <polyline points="8,78 20,70 34,66 48,60 62,54 74,42 84,28 92,16" {...line} />}
    </svg>
  )
}

function formatHintLabel(hint: string) {
  return hint.replace(/[-_]/g, ' ')
}
