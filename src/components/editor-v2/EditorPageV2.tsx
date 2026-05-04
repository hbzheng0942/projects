import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { LeftPanelV2 } from './left-panel/LeftPanelV2'
import { RightPanelV2 } from './right-panel/RightPanelV2'
import { CardCanvasV2 } from './canvas-v2/CardCanvasV2'
import { EditorShell } from './EditorShell'
import { ActivitySummaryBar } from './ActivitySummaryBar'
import { useStore } from '../../store'
import { useAuth } from '../../lib/auth/AuthProvider'
import {
  getActivityById,
  downloadActivityBlob,
  touchActivity,
} from '../../lib/cloud/activities'
import { getCardById } from '../../lib/cloud/cards'
import type { SerializedDesign } from '../../lib/cloud/serialize'
import { parseFile } from '../../parsers'
import type { CanvasPreset } from '../../types/canvas'

export function EditorPageV2() {
  const activity = useStore((s) => s.activity)
  const currentCardId = useStore((s) => s.currentCardId)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const cardIdParam = searchParams.get('cardId')
  const { user, loading: authLoading } = useAuth()
  const [hydrating, setHydrating] = useState(!!cardIdParam)
  const attempted = useRef<string | null>(null)
  const sportType = useStore((s) => s.sportType)
  const sportTypeExplicit = useStore((s) => s.sportTypeExplicit)
  const fallbackSportType = sportTypeExplicit ? sportType : undefined

  useEffect(() => {
    if (!cardIdParam) return
    if (currentCardId === cardIdParam && activity) {
      setHydrating(false)
      return
    }
    if (authLoading) return
    if (!user) {
      setHydrating(false)
      navigate('/')
      return
    }
    if (attempted.current === cardIdParam) return
    attempted.current = cardIdParam

    ;(async () => {
      try {
        const card = await getCardById(cardIdParam)
        if (!card || card.kind !== 'single' || card.activity_ids.length === 0) {
          setHydrating(false)
          navigate('/')
          return
        }
        const activityId = card.activity_ids[0]
        const row = await getActivityById(activityId)
        if (!row) {
          setHydrating(false)
          navigate('/')
          return
        }
        const blob = await downloadActivityBlob(row.blob_path)
        const file = new File([blob], row.file_name, {
          type: blob.type || 'application/octet-stream',
        })
        const parsed = await parseFile(file, { fallbackSportType })
        const store = useStore.getState()
        store.setActivity(parsed)
        store.setActivityFile(file, row.id)

        const d = card.design_json as SerializedDesign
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
        await touchActivity(row.id).catch(() => {})
        setHydrating(false)
      } catch (err) {
        console.warn('[trailsnap] failed to hydrate card:', err)
        setHydrating(false)
        navigate('/')
      }
    })()
  }, [cardIdParam, currentCardId, activity, user, authLoading, navigate, fallbackSportType])

  useEffect(() => {
    if (activity) return
    if (cardIdParam && hydrating) return
    navigate('/')
  }, [activity, hydrating, cardIdParam, navigate])

  if (!activity) return null

  return (
    <EditorShell
      leftPanel={<LeftPanelV2 />}
      canvas={<CardCanvasV2 />}
      rightPanel={<RightPanelV2 />}
      summaryBar={<ActivitySummaryBar />}
    />
  )
}
