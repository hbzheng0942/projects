import { useMemo } from 'react'
import { MultiMapWidget } from './MultiMapWidget'
import { autoKMeans, type Point2D } from '../../../lib/kmeans'
import type { ActivityRecord } from '../../../types/activitySet'

interface SplitPanelMapProps {
  px: { x: number; y: number; w: number; h: number }
  activities: ActivityRecord[]
  activeIds: string[]
}

/** Renders 2–4 mini-maps, one per geographic cluster of active trails. */
export function SplitPanelMap({ px, activities, activeIds }: SplitPanelMapProps) {
  const activeSet = new Set(activeIds)
  const active = activities.filter((a) => activeSet.has(a.id) && a.data && !a.parseError)

  const clusters = useMemo(() => {
    if (active.length === 0) return [] as { ids: string[]; records: ActivityRecord[] }[]
    const points: Point2D[] = active.map((a) => {
      const b = a.data!.bounds
      return [(b.west + b.east) / 2, (b.north + b.south) / 2]
    })
    const result = autoKMeans(points, 2, 4)
    const buckets: ActivityRecord[][] = Array.from({ length: result.k }, () => [])
    for (let i = 0; i < active.length; i++) {
      buckets[result.assignments[i]].push(active[i])
    }
    return buckets
      .map((records) => ({ records, ids: records.map((r) => r.id) }))
      .filter((c) => c.ids.length > 0)
  }, [active])

  if (clusters.length === 0) {
    return (
      <div
        className="absolute flex items-center justify-center text-on-surface-variant font-headline text-sm"
        style={{ left: px.x, top: px.y, width: px.w, height: px.h }}
      >
        No active trails
      </div>
    )
  }

  // Grid sizing: k=2 → 1x2, k=3 → 2x2 (one empty), k=4 → 2x2
  const cols = clusters.length === 2 ? 2 : 2
  const rows = clusters.length <= 2 ? 1 : 2
  const gap = 8
  const cellW = Math.floor((px.w - gap * (cols - 1)) / cols)
  const cellH = Math.floor((px.h - gap * (rows - 1)) / rows)

  return (
    <>
      {clusters.map((cluster, i) => {
        const col = i % cols
        const row = Math.floor(i / cols)
        const cellX = px.x + col * (cellW + gap)
        const cellY = px.y + row * (cellH + gap)
        return (
          <MultiMapWidget
            key={`split-${i}`}
            slotId={`split-${i}`}
            px={{ x: cellX, y: cellY, w: cellW, h: cellH }}
            activities={cluster.records}
            activeIds={cluster.ids}
          />
        )
      })}
    </>
  )
}
