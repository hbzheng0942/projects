import { useEffect, type ReactNode } from 'react'
import { TopNav } from '../layout/TopNav'
import { ExportDrawer } from './export/ExportDrawer'
import { useStore } from '../../store'
import { FlyoutPanel } from './left-panel/FlyoutPanel'

interface EditorShellProps {
  leftPanel: ReactNode
  canvas: ReactNode
  rightPanel: ReactNode
  summaryBar?: ReactNode
}

export function EditorShell({ leftPanel, canvas, rightPanel, summaryBar }: EditorShellProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        useStore.getState().setSelectedSlotIds([])
        useStore.getState().setFlyoutPanel(null)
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
        <div className="flex-1 relative flex flex-col overflow-hidden">
          <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-[radial-gradient(1200px_600px_at_50%_40%,#f3f4f6,#e5e7eb)]">
            <div className="pointer-events-none absolute inset-0 opacity-[0.28] [background-image:linear-gradient(rgba(75,85,99,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(75,85,99,0.12)_1px,transparent_1px)] [background-size:36px_36px]" />
            {canvas}
            <FlyoutPanel />
          </div>
          {summaryBar}
        </div>
        {rightPanel}
      </main>
      <ExportDrawer />
    </div>
  )
}
