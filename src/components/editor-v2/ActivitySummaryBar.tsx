import { useStore } from '../../store'
import { formatCalories, formatDistance, formatDuration, formatElevation, formatHeartRate, formatSpeed } from '../../lib/format'

export function ActivitySummaryBar() {
  const activity = useStore((s) => s.activity)
  if (!activity) return null

  const { summary } = activity
  const items = [
    { k: 'Distance', v: `${formatDistance(summary.distance)} km` },
    { k: 'Time', v: formatDuration(summary.movingTime || summary.duration) },
    { k: 'Avg Speed', v: `${formatSpeed(summary.avgSpeed)} km/h` },
    { k: 'Max Speed', v: `${formatSpeed(summary.maxSpeed)} km/h` },
    { k: 'Elev', v: `+${formatElevation(summary.elevationGain)} m` },
    { k: 'HR', v: `${formatHeartRate(summary.avgHeartRate)} bpm` },
    { k: 'Calories', v: `${formatCalories(summary.calories)} kcal` },
  ]

  return (
    <div className="border-t border-white/5 bg-surface-container-low/85 backdrop-blur-xl px-3 py-1.5">
      <div className="flex items-baseline gap-3 leading-none">
        <span className="shrink-0 text-[8px] leading-none font-headline uppercase tracking-widest text-on-surface-variant/70">
          Activity Summary
        </span>
        <div className="flex items-baseline gap-x-3 gap-y-1 flex-wrap">
        {items.map((item) => (
          <div key={item.k} className="shrink-0 leading-none flex items-baseline gap-1">
            <span className="text-[8px] font-headline text-on-surface-variant uppercase tracking-wider">
              {item.k}
            </span>
            <span className="text-[8px] font-headline text-on-surface">{item.v}</span>
          </div>
        ))}
        </div>
      </div>
    </div>
  )
}
