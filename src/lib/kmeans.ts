/**
 * Tiny k-means on 2D points. Deterministic seed via k-means++ pick.
 * Used to cluster trail centroids for the multi-activity split-panel mode.
 */

export type Point2D = [number, number]

export interface ClusterResult {
  k: number
  centroids: Point2D[]
  /** Index into the original points array → cluster id (0..k-1). */
  assignments: number[]
}

/** Run k-means with k ∈ [kMin, kMax]. Returns the best k by elbow (inter-cluster distance gap). */
export function autoKMeans(points: Point2D[], kMin = 2, kMax = 4): ClusterResult {
  if (points.length <= 1) {
    return { k: 1, centroids: [points[0] ?? [0, 0]], assignments: points.map(() => 0) }
  }
  const effectiveMax = Math.min(kMax, points.length)
  const effectiveMin = Math.min(kMin, effectiveMax)

  let bestResult: ClusterResult | null = null
  let bestScore = -Infinity

  for (let k = effectiveMin; k <= effectiveMax; k++) {
    const res = kmeans(points, k)
    const score = separationScore(points, res)
    // Elbow: prefer k that maximizes cluster separation minus a penalty for larger k.
    const adjusted = score - (k - effectiveMin) * 0.15
    if (adjusted > bestScore) {
      bestScore = adjusted
      bestResult = res
    }
  }

  return bestResult!
}

export function kmeans(points: Point2D[], k: number, maxIter = 20): ClusterResult {
  if (k <= 1) {
    const centroid = meanPoint(points)
    return { k: 1, centroids: [centroid], assignments: points.map(() => 0) }
  }

  // k-means++ seeding
  const centroids: Point2D[] = []
  centroids.push([...points[0]] as Point2D)
  while (centroids.length < k) {
    const dists = points.map((p) => {
      let min = Infinity
      for (const c of centroids) {
        const d = dist2(p, c)
        if (d < min) min = d
      }
      return min
    })
    const sum = dists.reduce((a, b) => a + b, 0) || 1
    let r = Math.random() * sum
    let pick = 0
    for (let i = 0; i < dists.length; i++) {
      r -= dists[i]
      if (r <= 0) {
        pick = i
        break
      }
    }
    centroids.push([...points[pick]] as Point2D)
  }

  const assignments = new Array(points.length).fill(0)

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false

    // Assign
    for (let i = 0; i < points.length; i++) {
      let best = 0
      let bestD = Infinity
      for (let c = 0; c < k; c++) {
        const d = dist2(points[i], centroids[c])
        if (d < bestD) {
          bestD = d
          best = c
        }
      }
      if (assignments[i] !== best) {
        assignments[i] = best
        changed = true
      }
    }

    // Recompute centroids
    for (let c = 0; c < k; c++) {
      const members = points.filter((_, i) => assignments[i] === c)
      if (members.length === 0) continue
      centroids[c] = meanPoint(members)
    }

    if (!changed) break
  }

  return { k, centroids, assignments }
}

function dist2(a: Point2D, b: Point2D): number {
  const dx = a[0] - b[0]
  const dy = a[1] - b[1]
  return dx * dx + dy * dy
}

function meanPoint(points: Point2D[]): Point2D {
  let sx = 0
  let sy = 0
  for (const p of points) {
    sx += p[0]
    sy += p[1]
  }
  return [sx / points.length, sy / points.length]
}

/** Mean inter-centroid distance — higher ⇒ clusters more spatially separated. */
function separationScore(points: Point2D[], r: ClusterResult): number {
  if (r.k <= 1) return 0
  let sum = 0
  let pairs = 0
  for (let i = 0; i < r.centroids.length; i++) {
    for (let j = i + 1; j < r.centroids.length; j++) {
      sum += Math.sqrt(dist2(r.centroids[i], r.centroids[j]))
      pairs += 1
    }
  }
  // Normalize by average intra-cluster spread so score is scale-invariant
  const spread = averageIntraSpread(points, r)
  return pairs === 0 ? 0 : sum / pairs / Math.max(spread, 0.0001)
}

function averageIntraSpread(points: Point2D[], r: ClusterResult): number {
  let total = 0
  let count = 0
  for (let c = 0; c < r.k; c++) {
    const members = points.filter((_, i) => r.assignments[i] === c)
    if (members.length === 0) continue
    const centroid = r.centroids[c]
    for (const m of members) {
      total += Math.sqrt(dist2(m, centroid))
      count += 1
    }
  }
  return count === 0 ? 0 : total / count
}
