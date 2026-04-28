import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { LeftPanelV2 } from './left-panel/LeftPanelV2'
import { RightPanelV2 } from './right-panel/RightPanelV2'
import { CardCanvasV2 } from './canvas-v2/CardCanvasV2'
import { EditorShell } from './EditorShell'
import { useStore } from '../../store'
import { getCard, upsertCard } from '../../lib/db/local'
import { serializeDesign } from '../../lib/db/serializeDesign'

export function EditorPageV2() {
  const activity = useStore((s) => s.activity)
  const currentCardId = useStore((s) => s.currentCardId)
  const currentActivityId = useStore((s) => s.currentActivityId)
  const hydrateFromHistory = useStore((s) => s.hydrateFromHistory)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const activityIdParam = searchParams.get('activityId')
  const [hydrationStatus, setHydrationStatus] = useState<'idle' | 'pending' | 'done' | 'failed'>(
    activityIdParam ? 'pending' : 'idle',
  )
  const hydrateAttemptedRef = useRef<string | null>(null)

  // 1. If a ?activityId is in the URL and the store doesn't already have it
  //    loaded, rehydrate from IndexedDB. Runs at most once per id.
  useEffect(() => {
    if (!activityIdParam) return
    if (currentActivityId === activityIdParam) {
      setHydrationStatus('done')
      return
    }
    if (hydrateAttemptedRef.current === activityIdParam) return
    hydrateAttemptedRef.current = activityIdParam
    setHydrationStatus('pending')
    hydrateFromHistory(activityIdParam)
      .then((ok) => setHydrationStatus(ok ? 'done' : 'failed'))
      .catch((err) => {
        console.warn('[trailsnap] hydrate failed:', err)
        setHydrationStatus('failed')
      })
  }, [activityIdParam, currentActivityId, hydrateFromHistory])

  // 2. Bounce to landing only when there's truly nothing to recover from:
  //    no live activity AND (no ?activityId param OR hydration finished
  //    without finding a match).
  useEffect(() => {
    if (activity) return
    if (activityIdParam && hydrationStatus !== 'failed') return
    navigate('/')
  }, [activity, hydrationStatus, activityIdParam, navigate])

  // 3. Debounced auto-save of the design state to the current card row.
  //    Saves only the JSON — the thumbnail is captured at export time, where
  //    the rendered PNG is already on hand.
  //    We subscribe to each design slice individually so this component only
  //    re-renders when one of them actually changes (avoids the infinite-loop
  //    pitfall of returning a fresh array from the selector).
  const mapStyle = useStore((s) => s.mapStyle)
  const trailStyle = useStore((s) => s.trailStyle)
  const background = useStore((s) => s.background)
  const templateId = useStore((s) => s.templateId)
  const slotAssignments = useStore((s) => s.slotAssignments)
  const stylePresetId = useStore((s) => s.stylePresetId)
  const slotOverrides = useStore((s) => s.slotOverrides)
  const canvasSize = useStore((s) => s.canvasSize)
  const fontColor = useStore((s) => s.fontColor)
  const mapOpacity = useStore((s) => s.mapOpacity)
  const kmMarkers = useStore((s) => s.kmMarkers)
  const gradientEncoding = useStore((s) => s.gradientEncoding)
  const editorMode = useStore((s) => s.editorMode)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!currentCardId || !currentActivityId) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      try {
        const existing = await getCard(currentCardId)
        await upsertCard({
          id: currentCardId,
          activityId: currentActivityId,
          design: serializeDesign(useStore.getState()),
          thumbnailDataUrl: existing?.thumbnailDataUrl ?? null,
          updatedAt: Date.now(),
          cloudId: existing?.cloudId ?? null,
        })
      } catch (err) {
        console.warn('[trailsnap] auto-save failed:', err)
      }
    }, 1500)
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [
    currentCardId, currentActivityId,
    mapStyle, trailStyle, background, templateId, slotAssignments,
    stylePresetId, slotOverrides, canvasSize, fontColor, mapOpacity,
    kmMarkers, gradientEncoding, editorMode,
  ])

  if (!activity) return null

  return (
    <EditorShell
      leftPanel={<LeftPanelV2 />}
      canvas={<CardCanvasV2 />}
      rightPanel={<RightPanelV2 />}
    />
  )
}
