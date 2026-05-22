import type { CanvasPreset, CanvasSize, MapStyleId, TrailStyle, BackgroundConfig, DataWidgetConfig } from '../types/canvas'

export const MAP_STYLES: Record<MapStyleId, { url: string; label: string }> = {
  arctic: {
    url: '/styles/arctic.json',
    label: 'Arctic',
  },
  aureole: {
    url: '/styles/aureole.json',
    label: 'Aureole',
  },
  'aurora-radar': {
    url: '/styles/aurora-radar.json',
    label: 'Aurora Radar',
  },
  'bathymetric-cyan': {
    url: '/styles/bathymetric-cyan.json',
    label: 'Bathymetric Cyan',
  },
  bubblegum: {
    url: '/styles/bubblegum.json',
    label: 'Bubblegum',
  },
  candy: {
    url: '/styles/candy.json',
    label: 'Candy',
  },
  dark: {
    url: '/styles/dark.json',
    label: 'Dark',
  },
  dusty: {
    url: '/styles/dusty.json',
    label: 'Dusty',
  },
  golden: {
    url: '/styles/golden.json',
    label: 'Golden',
  },
  ivory: {
    url: '/styles/ivory.json',
    label: 'Ivory',
  },
  'lavender-print': {
    url: '/styles/lavender-print.json',
    label: 'Lavender Print',
  },
  lavender: {
    url: '/styles/lavender.json',
    label: 'Lavender',
  },
  'midnight-aureole': {
    url: '/styles/midnight-aureole.json',
    label: 'Midnight Aureole',
  },
  mint: {
    url: '/styles/mint.json',
    label: 'Mint',
  },
  monochrome: {
    url: '/styles/monochrome.json',
    label: 'Monochrome',
  },
  outdoors: {
    url: '/styles/outdoors.json',
    label: 'Outdoors',
  },
  'peach-blossom': {
    url: '/styles/peach_blossom.json',
    label: 'Peach Blossom',
  },
  'polar-hud': {
    url: '/styles/polar-hud.json',
    label: 'Polar HUD',
  },
  'primary-grid': {
    url: '/styles/primary-grid.json',
    label: 'Primary Grid',
  },
  'railway-annual': {
    url: '/styles/railway-annual.json',
    label: 'Railway Annual',
  },
  'riso-orchard': {
    url: '/styles/riso-orchard.json',
    label: 'Riso Orchard',
  },
  sand: {
    url: '/styles/sand.json',
    label: 'Sand',
  },
  'sand-sage': {
    url: '/styles/sand-sage.json',
    label: 'Sand Sage',
  },
  sandstormink: {
    url: '/styles/sandstormink.json',
    label: 'Sandstormink',
  },
  'screenprint-pop': {
    url: '/styles/screenprint-pop.json',
    label: 'Screenprint Pop',
  },
  'thermal-noir': {
    url: '/styles/thermal-noir.json',
    label: 'Thermal Noir',
  },
  'soviet-cartography': {
    url: '/styles/soviet_cartography.json',
    label: 'Soviet Cartography',
  },
  blueprint: {
    url: '/styles/blueprint.json',
    label: 'Blueprint',
  },
  whiteprint: {
    url: '/styles/whiteprint.json',
    label: 'Whiteprint',
  },
  blackprint: {
    url: '/styles/blackprint.json',
    label: 'Blackprint',
  },
  'copper-oxide': {
    url: '/styles/copper-oxide.json',
    label: 'Copper Oxide',
  },
  coral: {
    url: '/styles/coral.json',
    label: 'Coral',
  },
  'cyber-lime': {
    url: '/styles/cyber_lime.json',
    label: 'Cyber Lime',
  },
  'icy-violet': {
    url: '/styles/icy_violet.json',
    label: 'Icy Violet',
  },
  neon: {
    url: '/styles/neon.json',
    label: 'Neon',
  },
  pistachio: {
    url: '/styles/pistachio.json',
    label: 'Pistachio',
  },
  'tea-house': {
    url: '/styles/tea_house.json',
    label: 'Tea House',
  },
  moonlight: {
    url: '/styles/moonlight.json',
    label: 'Moonlight',
  },
  'sepia-antique': {
    url: '/styles/sepia-antique.json',
    label: 'Sepia Antique',
  },
  'parchment-fade': {
    url: '/styles/parchment-fade.json',
    label: 'Parchment Fade',
  },
  'voltage-red': {
    url: '/styles/voltage-red.json',
    label: 'Voltage Red',
  },
  'noir-signal': {
    url: '/styles/noir-signal.json',
    label: 'Noir Signal',
  },
  'cyanotype-grid': {
    url: '/styles/cyanotype-grid.json',
    label: 'Cyanotype Grid',
  },
  'harbor-gold': {
    url: '/styles/harbor-gold.json',
    label: 'Harbor Gold',
  },
  inverted: {
    url: '/styles/inverted.json',
    label: 'Inverted',
  },
  superman: {
    url: '/styles/superman.json',
    label: 'Superman',
  },
  decimal: {
    url: '/styles/decimal.json',
    label: 'Decimal',
  },
  odyssey: {
    url: '/styles/odyssey.json',
    label: 'Odyssey',
  },
  noir: {
    url: '/styles/noir.json',
    label: 'Noir',
  },
  satellite: {
    url: '/styles/satellite.json',
    label: 'Satellite',
  },
}

export const TRAIL_COLORS = [
  '#00FF88', // neon green (default)
  '#FF6B2B', // speed orange
  '#38BDF8', // blue
  '#FF10F0', // neon pink
  '#FFD700', // gold
  '#FF3B3B', // red
  '#FFFFFF', // white
  '#000000', // black
]

export const CANVAS_SIZES: Record<CanvasPreset, CanvasSize> = {
  '1:1': { preset: '1:1', width: 1080, height: 1080 },
  '3:4': { preset: '3:4', width: 1080, height: 1440 },
  '9:16': { preset: '9:16', width: 1080, height: 1920 },
  '16:9': { preset: '16:9', width: 1920, height: 1080 },
}

export const CANVAS_SIZE_LABELS: Record<CanvasPreset, string> = {
  '1:1': '1080 x 1080',
  '3:4': '1080 x 1440',
  '9:16': '1080 x 1920',
  '16:9': '1920 x 1080',
}

export const CANVAS_SIZE_DESCRIPTIONS: Record<CanvasPreset, string> = {
  '1:1': 'INS / WeChat',
  '3:4': 'iPhone / Portrait',
  '9:16': 'Story / Cover',
  '16:9': 'Landscape / Wallpaper',
}

export const DEFAULT_TRAIL_STYLE: TrailStyle = {
  color: '#00FF88',
  thickness: 3,
  glowIntensity: 3,
}

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  type: 'solid',
  solidColor: '#0e0e13',
  gradientColors: ['#1A1A25', '#0D0D15'],
  gradientAngle: 135,
  imageUrl: null,
  opacity: 1,
  adjustments: {
    brightness: -20,
    contrast: 0,
    blur: 2,
  },
  imageCrop: { x: 0.5, y: 0.5, scale: 1 },
  vignette: 0,
}

export const DEFAULT_CANVAS_SIZE = CANVAS_SIZES['3:4']

export function createDefaultWidgets(canvasWidth: number, canvasHeight: number): DataWidgetConfig[] {
  const widgetW = 200
  const widgetH = 80
  const gap = 16
  const totalW = widgetW * 4 + gap * 3
  const startX = (canvasWidth - totalW) / 2
  const y = canvasHeight - widgetH - 60

  return [
    { id: 'distance', type: 'distance', visible: true, label: 'Distance', position: { x: startX, y, width: widgetW, height: widgetH } },
    { id: 'time', type: 'time', visible: true, label: 'Time', position: { x: startX + widgetW + gap, y, width: widgetW, height: widgetH } },
    { id: 'avgSpeed', type: 'avgSpeed', visible: true, label: 'Avg Speed', position: { x: startX + (widgetW + gap) * 2, y, width: widgetW, height: widgetH } },
    { id: 'elevation', type: 'elevation', visible: true, label: 'Climb', position: { x: startX + (widgetW + gap) * 3, y, width: widgetW, height: widgetH } },
    { id: 'heartRate', type: 'heartRate', visible: false, label: 'Heart Rate', position: { x: startX, y: y - widgetH - gap, width: widgetW, height: widgetH } },
    { id: 'speed', type: 'speed', visible: false, label: 'Max Speed', position: { x: startX + widgetW + gap, y: y - widgetH - gap, width: widgetW, height: widgetH } },
    { id: 'calories', type: 'calories', visible: false, label: 'Calories', position: { x: startX + (widgetW + gap) * 2, y: y - widgetH - gap, width: widgetW, height: widgetH } },
  ]
}

export const SUPPORTED_EXTENSIONS = ['gpx', 'fit', 'tcx', 'kml', 'xml']

/** Colors for activityType mode in multi-activity view */
export const ACTIVITY_TYPE_COLORS: Record<string, string> = {
  ride: '#38BDF8',   // sky blue
  run: '#FF6B2B',    // orange
  hike: '#22C55E',   // emerald
  walk: '#A78BFA',   // violet
  other: '#E2E8F0',  // slate
}

/** Cool-to-warm gradient stops for chronological color mode (0..1 → hex). */
export const CHRONOLOGICAL_COLOR_STOPS: [number, string][] = [
  [0.0, '#38BDF8'],   // sky blue (earliest)
  [0.33, '#A78BFA'],  // violet
  [0.66, '#F472B6'],  // pink
  [1.0, '#FB923C'],   // warm orange (latest)
]

/** Threshold (km) above which split-panel mode auto-activates. */
export const SPLIT_PANEL_THRESHOLD_KM = 800
