import { useStore } from '../../store'
import { formatDuration, formatElevation, formatSpeed } from '../../lib/format'

export function MultiSummaryBar() {
  const activitySet = useStore((s) => s.activitySet)
  if (!activitySet) return null

  const agg = activitySet.aggregates
  const avgSpeedKmh = agg.totalMovingTime > 0 ? agg.totalDistance / (agg.totalMovingTime / 3600) : 0
  const items = [
    { k: 'Activities', v: String(agg.activityCount) },
    { k: 'Distance', v: `${agg.totalDistance.toFixed(1)} km` },
    { k: 'Time', v: formatDuration(agg.totalMovingTime) },
    { k: 'Avg Speed', v: `${formatSpeed(avgSpeedKmh)} km/h` },
    { k: 'Fastest', v: `${formatSpeed(agg.fastestAvgSpeedKmh)} km/h` },
    { k: 'Elev', v: `+${formatElevation(agg.totalElevGain)} m` },
    { k: 'Biggest Climb', v: `+${formatElevation(agg.highestSingleElevGainM)} m` },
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
