export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`
  return (meters / 1000).toFixed(1)
}

export function formatDistanceUnit(meters: number): string {
  return meters < 1000 ? 'm' : 'km'
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  return `${m}:${s.toString().padStart(2, '0')}`
}


export function formatSpeed(kmh: number | undefined): string {
  if (kmh == null || !isFinite(kmh)) return '0.0'
  return kmh.toFixed(1)
}

export function formatElevation(meters: number): string {
  return `${Math.round(meters)}`
}

export function formatHeartRate(bpm: number | undefined): string {
  return bpm ? `${Math.round(bpm)}` : '--'
}

export function formatCalories(kcal: number | undefined): string {
  return kcal ? `${Math.round(kcal)}` : '--'
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`
}
