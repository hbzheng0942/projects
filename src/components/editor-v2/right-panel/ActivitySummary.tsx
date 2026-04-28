import { useStore } from '../../../store'
import { formatDistance, formatDuration, formatElevation, formatHeartRate, formatSpeed } from '../../../lib/format'

export function ActivitySummary() {
  const activity = useStore((s) => s.activity)
  if (!activity) return null

  const { summary } = activity
  const stats = [
    { label: 'Distance', value: `${formatDistance(summary.distance)} km` },
    { label: 'Moving Time', value: formatDuration(summary.movingTime) },
    { label: 'Avg Speed', value: summary.avgSpeed > 0 ? `${formatSpeed(summary.avgSpeed)} km/h` : '--' },
    { label: 'Elev Gain', value: `+${formatElevation(summary.elevationGain)} m` },
    { label: 'Heart Rate', value: summary.avgHeartRate ? `${formatHeartRate(summary.avgHeartRate)} bpm` : '--' },
    { label: 'Max Speed', value: summary.maxSpeed > 0 ? `${formatSpeed(summary.maxSpeed)} km/h` : '--' },
    { label: 'Calories', value: (summary.calories ?? 0) > 0 ? `${summary.calories} kcal` : '--' },
  ]

  return (
    <div className="bg-surface-container-high rounded-xl p-4 border border-white/5">
      <div className="flex justify-between items-center mb-4">
        <span className="text-[10px] font-headline font-bold uppercase text-on-surface-variant tracking-wider">
          Movement Data
        </span>
        <span className="material-symbols-outlined text-xs text-primary">analytics</span>
      </div>

      <div className="grid grid-cols-2 gap-y-4 gap-x-2">
        {stats.map((stat) => (
          <div key={stat.label}>
            <p className="text-[8px] font-headline uppercase text-on-surface-variant mb-0.5">
              {stat.label}
            </p>
            <p className="text-sm font-bold font-headline text-on-surface">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
