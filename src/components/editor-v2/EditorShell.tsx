import { useEffect, type ReactNode } from 'react'
import { TopNav } from '../layout/TopNav'
import { ExportDrawer } from './export/ExportDrawer'
import { useStore } from '../../store'

interface EditorShellProps {
  leftPanel: ReactNode
  canvas: ReactNode
  rightPanel: ReactNode
}

export function EditorShell({ leftPanel, canvas, rightPanel }: EditorShellProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        useStore.getState().setSelectedSlotIds([])
        useStore.getState().setExportDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <TopNav showStats onExport={() => useStore.getState().setExportDrawerOpen(true)} />
      <main className="flex flex-1 overflow-hidden">
        {leftPanel}
        <div className="flex-1 relative flex items-center justify-center bg-surface canvas-checkerboard overflow-hidden">
          {canvas}
        </div>
        {rightPanel}
      </main>
      <ExportDrawer />
    </div>
  )
}
