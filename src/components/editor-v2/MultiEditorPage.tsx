import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { EditorShell } from './EditorShell'
import { MultiLeftPanel } from './left-panel/MultiLeftPanel'
import { MultiRightPanel } from './right-panel/MultiRightPanel'
import { MultiCanvas } from './canvas-v2/MultiCanvas'
import { MultiSummaryBar } from './MultiSummaryBar'
import { useStore } from '../../store'
import { useAuth } from '../../lib/auth/AuthProvider'
import { getActivityById, downloadActivityBlob } from '../../lib/cloud/activities'
import { getCardById } from '../../lib/cloud/cards'
import type { SerializedMultiDesign } from '../../lib/cloud/serialize'
import { parseFile } from '../../parsers'
import { inferMultiActivityType } from '../../lib/sportType'
import type { ActivityRecord } from '../../types/activitySet'
import type { CanvasPreset } from '../../types/canvas'

export function MultiEditorPage() {
  const activitySet = useStore((s) => s.activitySet)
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
    if (currentCardId === cardIdParam && activitySet) {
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
        if (!card || card.kind !== 'multi' || card.activity_ids.length === 0) {
          setHydrating(false)
          navigate('/')
          return
        }

        const records: ActivityRecord[] = []
        for (const aid of card.activity_ids) {
          try {
            const row = await getActivityById(aid)
            if (!row) continue
            const blob = await downloadActivityBlob(row.blob_path)
            const file = new File([blob], row.file_name, {
              type: blob.type || 'application/octet-stream',
            })
            const data = await parseFile(file, { fallbackSportType })
            records.push({
              id: row.id,
              fileName: row.file_name,
              data,
              activityType: inferMultiActivityType(data.sportHint, fallbackSportType),
              startTime: data.summary.startTime || row.start_time || new Date().toISOString(),
              file,
            })
          } catch (err) {
            console.warn('[trailsnap] failed to load activity', aid, err)
          }
        }

        if (records.length === 0) {
          setHydrating(false)
          navigate('/')
          return
        }

        useStore.getState().setActivitySetPreserveDesign(records)
        const d = card.design_json as SerializedMultiDesign
        useStore.setState({
          mapStyle: d.mapStyle,
          trailStyle: { ...d.trailStyle },
          background: { ...d.background },
          layoutTemplate: d.layoutTemplate,
          multiSlotAssignments: { ...d.multiSlotAssignments },
          stylePresetId: d.stylePresetId,
          canvasSize: { ...d.canvasSize, preset: d.canvasSize.preset as CanvasPreset },
          fontColor: d.fontColor,
          mapOpacity: d.mapOpacity,
          trailColorMode: d.trailColorMode,
          editorMode: d.editorMode,
          showActivityMeta: d.showActivityMeta ?? true,
          currentCardId: card.id,
        })
        setHydrating(false)
      } catch (err) {
        console.warn('[trailsnap] failed to hydrate multi card:', err)
        setHydrating(false)
        navigate('/')
      }
    })()
  }, [cardIdParam, currentCardId, activitySet, user, authLoading, navigate, fallbackSportType])

  useEffect(() => {
    if (activitySet) return
    if (cardIdParam && hydrating) return
    navigate('/')
  }, [activitySet, hydrating, cardIdParam, navigate])

  if (!activitySet) return null

  return (
    <EditorShell
      leftPanel={<MultiLeftPanel />}
      canvas={<MultiCanvas />}
      rightPanel={<MultiRightPanel />}
      summaryBar={<MultiSummaryBar />}
    />
  )
}
