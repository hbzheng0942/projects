export interface GuideRect {
  x: number
  y: number
  w: number
  h: number
}

export interface AlignmentGuide {
  axis: 'x' | 'y'
  position: number
}

interface GuideTarget {
  position: number
}

const GUIDE_THRESHOLD_PX = 5

export function computeAlignmentGuides(
  activeId: string,
  active: GuideRect,
  candidates: Record<string, GuideRect>,
  canvas: { width: number; height: number },
): AlignmentGuide[] {
  const verticalTargets: GuideTarget[] = [
    { position: 0 },
    { position: canvas.width / 2 },
    { position: canvas.width },
  ]
  const horizontalTargets: GuideTarget[] = [
    { position: 0 },
    { position: canvas.height / 2 },
    { position: canvas.height },
  ]

  for (const [id, rect] of Object.entries(candidates)) {
    if (id === activeId) continue
    verticalTargets.push(
      { position: rect.x },
      { position: rect.x + rect.w / 2 },
      { position: rect.x + rect.w },
    )
    horizontalTargets.push(
      { position: rect.y },
      { position: rect.y + rect.h / 2 },
      { position: rect.y + rect.h },
    )
  }

  const activeX = [active.x, active.x + active.w / 2, active.x + active.w]
  const activeY = [active.y, active.y + active.h / 2, active.y + active.h]
  const x = closestGuide(activeX, verticalTargets)
  const y = closestGuide(activeY, horizontalTargets)

  const guides: AlignmentGuide[] = []
  if (x != null) guides.push({ axis: 'x', position: x })
  if (y != null) guides.push({ axis: 'y', position: y })
  return guides
}

function closestGuide(activePositions: number[], targets: GuideTarget[]): number | null {
  let best: { distance: number; position: number } | null = null
  for (const activePosition of activePositions) {
    for (const target of targets) {
      const distance = Math.abs(activePosition - target.position)
      if (distance > GUIDE_THRESHOLD_PX) continue
      if (!best || distance < best.distance) {
        best = { distance, position: target.position }
      }
    }
  }
  return best?.position ?? null
}

export function AlignmentGuidesOverlay({
  guides,
  canvas,
}: {
  guides: AlignmentGuide[]
  canvas: { width: number; height: number }
}) {
  if (guides.length === 0) return null

  return (
    <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 30 }}>
      {guides.map((guide, index) => (
        <div
          key={`${guide.axis}-${guide.position}-${index}`}
          className="absolute bg-primary shadow-[0_0_10px_rgba(0,255,136,0.75)]"
          style={guide.axis === 'x'
            ? {
                left: guide.position,
                top: 0,
                width: 1,
                height: canvas.height,
                transform: 'translateX(-0.5px)',
              }
            : {
                left: 0,
                top: guide.position,
                width: canvas.width,
                height: 1,
                transform: 'translateY(-0.5px)',
              }}
        />
      ))}
    </div>
  )
}
