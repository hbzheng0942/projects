import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { EditorShell } from './EditorShell'
import { MultiLeftPanel } from './left-panel/MultiLeftPanel'
import { MultiRightPanel } from './right-panel/MultiRightPanel'
import { MultiCanvas } from './canvas-v2/MultiCanvas'
import { useStore } from '../../store'

export function MultiEditorPage() {
  const activitySet = useStore((s) => s.activitySet)
  const navigate = useNavigate()

  useEffect(() => {
    if (!activitySet) navigate('/')
  }, [activitySet, navigate])

  if (!activitySet) return null

  return (
    <EditorShell
      leftPanel={<MultiLeftPanel />}
      canvas={<MultiCanvas />}
      rightPanel={<MultiRightPanel />}
    />
  )
}
