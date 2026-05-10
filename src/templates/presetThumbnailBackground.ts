import type { StylePreset } from './types'

export function getPresetThumbnailBackground(preset: StylePreset) {
  const bg = preset.thumbnailBackground
  if (bg.type === 'gradient') {
    const angle = bg.gradientAngle ?? 135
    return `linear-gradient(${angle}deg, ${bg.gradientColors[0]}, ${bg.gradientColors[1]})`
  }
  return bg.solidColor
}
