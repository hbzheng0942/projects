import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { LeftPanelV2 } from './left-panel/LeftPanelV2'
import { RightPanelV2 } from './right-panel/RightPanelV2'
import { CardCanvasV2 } from './canvas-v2/CardCanvasV2'
import { EditorShell } from './EditorShell'
import { useStore } from '../../store'
import { useAuth } from '../../lib/auth/AuthProvider'
import {
  getActivityById,
  downloadActivityBlob,
  touchActivity,
} from '../../lib/cloud/activities'
import { getLatestCardForActivity } from '../../lib/cloud/cards'
import { parseFile } from '../../parsers'
import type { CanvasPreset } from '../../types/canvas'

export function EditorPageV2() {
  const activity = useStore((s) => s.activity)
  const currentFileHash = useStore((s) => s.currentFileHash)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const activityIdParam = searchParams.get('activityId')
  const { user, loading: authLoading } = useAuth()
  const [hydrating, setHydrating] = useState(!!activityIdParam)
  const attempted = useRef<string | null>(null)

  // Hydrate from cloud when ?activityId is present and the store doesn't already
  // have it loaded. Runs at most once per id.
  useEffect(() => {
    if (!activityIdParam) return
    if (currentFileHash === activityIdParam) {
      setHydrating(false)
      return
    }
    if (authLoading) return
    if (!user) {
      // Anonymous deep-link to a saved activity isn't viable — bounce home.
      setHydrating(false)
      navigate('/')
      return
    }
    if (attempted.current === activityIdParam) return
    attempted.current = activityIdParam

    ;(async () => {
      try {
        const row = await getActivityById(activityIdParam)
        if (!row) {
          setHydrating(false)
          navigate('/')
          return
        }
        const blob = await downloadActivityBlob(row.blob_path)
        const file = new File([blob], row.file_name, {
          type: blob.type || 'application/octet-stream',
        })
        const parsed = await parseFile(file)
        const store = useStore.getState()
        store.setActivity(parsed)
        store.setActivityFile(file, row.id)

        // Overlay the saved design on top of the freshly-defaulted state.
        const card = await getLatestCardForActivity(row.id)
        if (card) {
          const d = card.design_json
          useStore.setState({
            mapStyle: d.mapStyle,
            trailStyle: { ...d.trailStyle },
            background: { ...d.background },
            templateId: d.templateId,
            slotAssignments: { ...d.slotAssignments },
            stylePresetId: d.stylePresetId,
            slotOverrides: { ...d.slotOverrides },
            canvasSize: { ...d.canvasSize, preset: d.canvasSize.preset as CanvasPreset },
            fontColor: d.fontColor,
            mapOpacity: d.mapOpacity,
            kmMarkers: d.kmMarkers,
            gradientEncoding: d.gradientEncoding,
            editorMode: d.editorMode,
            currentCardId: card.id,
          })
        }
        await touchActivity(row.id).catch(() => {})
        setHydrating(false)
      } catch (err) {
        console.warn('[trailsnap] failed to hydrate activity:', err)
        setHydrating(false)
        navigate('/')
      }
    })()
  }, [activityIdParam, currentFileHash, user, authLoading, navigate])

  // Bounce to landing only when there's nothing to recover from.
  useEffect(() => {
    if (activity) return
    if (activityIdParam && hydrating) return
    navigate('/')
  }, [activity, hydrating, activityIdParam, navigate])

  if (!activity) return null

  return (
    <EditorShell
      leftPanel={<LeftPanelV2 />}
      canvas={<CardCanvasV2 />}
      rightPanel={<RightPanelV2 />}
    />
  )
}
