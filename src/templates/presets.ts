import type { StylePreset, StylePresetId } from './types'

/*
 * Six curated bundles of (mapStyle, trail color/thickness/glow, background,
 * typography). Selecting a preset restyles the whole card in one click.
 * Mutations are applied through the existing store setters so legacy fields
 * (mapStyle, trailStyle, background) stay the single source of truth.
 */

export const STYLE_PRESETS: Record<StylePresetId, StylePreset> = {
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    description: 'Neon on black — urban night ride',
    mapStyle: 'noir',
    trail: { color: '#00FF88', thickness: 3, glowIntensity: 3 },
    background: {
      type: 'solid',
      solidColor: '#0E0E13',
      gradientColors: ['#1A1A25', '#0D0D15'],
      gradientAngle: 135,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: 0, contrast: 0, blur: 0 },
    },
    typography: {
      headlineFamily: '"Space Grotesk", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#00FF88',
      onSurfaceColor: '#F5F5F7',
    },
  },

  sunrise: {
    id: 'sunrise',
    name: 'Sunrise',
    description: 'Warm gradient, gravel and trail rides',
    mapStyle: 'outdoors',
    trail: { color: '#FF6B2B', thickness: 4, glowIntensity: 3 },
    background: {
      type: 'gradient',
      solidColor: '#2A1810',
      gradientColors: ['#3A1F10', '#0D0605'],
      gradientAngle: 160,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: 0, contrast: 0, blur: 0 },
    },
    typography: {
      headlineFamily: '"Space Grotesk", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#FF6B2B',
      onSurfaceColor: '#FFE9D8',
    },
  },

  forest: {
    id: 'forest',
    name: 'Forest',
    description: 'Deep green terrain for MTB',
    mapStyle: 'outdoors',
    trail: { color: '#38BDF8', thickness: 3, glowIntensity: 2 },
    background: {
      type: 'gradient',
      solidColor: '#0F1E14',
      gradientColors: ['#0F1E14', '#06100B'],
      gradientAngle: 135,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: 0, contrast: 0, blur: 0 },
    },
    typography: {
      headlineFamily: '"Manrope", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#38BDF8',
      onSurfaceColor: '#D9F1E4',
    },
  },

  moonlight: {
    id: 'moonlight',
    name: 'Moonlight',
    description: 'Pure black and white',
    mapStyle: 'moonlight',
    trail: { color: '#000000', thickness: 6, glowIntensity: 3 },
    background: {
      type: 'solid',
      solidColor: '#0A0A0A',
      gradientColors: ['#0A0A0A', '#000000'],
      gradientAngle: 135,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: 0, contrast: 0, blur: 0 },
    },
    typography: {
      headlineFamily: '"Space Grotesk", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#FFFFFF',
      onSurfaceColor: '#CCCCCC',
    },
    fontColor: '#FFFFFF',
  },

  neon: {
    id: 'neon',
    name: 'Neon',
    description: 'High-contrast red on near-black',
    mapStyle: 'dark-matter',
    trail: { color: '#FF3B3B', thickness: 4, glowIntensity: 5 },
    background: {
      type: 'solid',
      solidColor: '#05050A',
      gradientColors: ['#05050A', '#000000'],
      gradientAngle: 135,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: 0, contrast: 0, blur: 0 },
    },
    typography: {
      headlineFamily: '"Space Grotesk", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#FF3B3B',
      onSurfaceColor: '#FFE5E5',
    },
  },

  decimal: {
    id: 'decimal',
    name: 'Decimal',
    description: 'Clean white trail on decimal map',
    mapStyle: 'decimal',
    trail: { color: '#078f76', thickness: 3, glowIntensity: 2 },
    background: {
      type: 'solid',
      solidColor: '#101014',
      gradientColors: ['#16161C', '#08080C'],
      gradientAngle: 135,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: 0, contrast: 0, blur: 0 },
    },
    typography: {
      headlineFamily: '"Space Grotesk", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#FFFFFF',
      onSurfaceColor: '#E5E5EA',
    },
  },

  paper: {
    id: 'paper',
    name: 'Paper',
    description: 'Print-style light theme',
    mapStyle: 'monochrome',
    trail: { color: '#1A1A1A', thickness: 3, glowIntensity: 0 },
    background: {
      type: 'solid',
      solidColor: '#F5F3EE',
      gradientColors: ['#F5F3EE', '#E9E6DE'],
      gradientAngle: 135,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: 0, contrast: 0, blur: 0 },
    },
    typography: {
      headlineFamily: '"Manrope", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#1A1A1A',
      onSurfaceColor: '#555555',
    },
  },

  'photo-neon': {
    id: 'photo-neon',
    name: 'Night Ride',
    description: 'Neon trail on pure black — no map needed',
    mapStyle: 'dark-matter',
    trail: { color: '#00FF88', thickness: 3, glowIntensity: 3.5 },
    background: {
      type: 'solid',
      solidColor: '#0a0a0a',
      gradientColors: ['#0a0a0a', '#0a0a0a'],
      gradientAngle: 0,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: -5, contrast: 10, blur: 0 },
      vignette: 0.5,
    },
    typography: {
      headlineFamily: '"Space Grotesk", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#00FF88',
      onSurfaceColor: '#F5F5F7',
    },
    editorMode: 'photo',
  },

  'photo-warm': {
    id: 'photo-warm',
    name: 'Golden Hour',
    description: 'Warm cinematic — upload your ride photo',
    mapStyle: 'outdoors',
    trail: { color: '#FF6B2B', thickness: 3, glowIntensity: 2 },
    background: {
      type: 'image',
      solidColor: '#1a0e05',
      gradientColors: ['#1a0e05', '#0a0000'],
      gradientAngle: 135,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: -15, contrast: 5, blur: 0 },
      vignette: 0.6,
    },
    typography: {
      headlineFamily: '"Space Grotesk", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#FF6B2B',
      onSurfaceColor: '#FFFFFF',
    },
    editorMode: 'photo',
  },

  'photo-clean': {
    id: 'photo-clean',
    name: 'Clean',
    description: 'Minimal white trail on your photo',
    mapStyle: 'monochrome',
    trail: { color: '#FFFFFF', thickness: 2.5, glowIntensity: 1 },
    background: {
      type: 'image',
      solidColor: '#111111',
      gradientColors: ['#111111', '#000000'],
      gradientAngle: 180,
      imageUrl: null,
      opacity: 1,
      adjustments: { brightness: -10, contrast: 0, blur: 2 },
      vignette: 0.3,
    },
    typography: {
      headlineFamily: '"Space Grotesk", sans-serif',
      bodyFamily: '"Manrope", sans-serif',
      primaryColor: '#FFFFFF',
      onSurfaceColor: 'rgba(255,255,255,0.75)',
    },
    editorMode: 'photo',
  },
}

export const STYLE_PRESET_ORDER: StylePresetId[] = [
  'midnight',
  'sunrise',
  'forest',
  'moonlight',
  'neon',
  'paper',
  'decimal',
  'photo-neon',
  'photo-warm',
  'photo-clean',
]
