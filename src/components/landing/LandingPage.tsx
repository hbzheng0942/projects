import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../layout/TopNav'
import { UploadZone } from './UploadZone'
import { PresetCards } from './PresetCards'
import { SportTypeSelector } from './SportTypeSelector'
import { EditorModeDialog } from './EditorModeDialog'
import { ModeToggle } from './ModeToggle'
import { useStore } from '../../store'
import { ThirdPartyImportDialog } from './ThirdPartyImportDialog'

export function LandingPage() {
  const [showModeDialog, setShowModeDialog] = useState(false)
  const [showImportDialog, setShowImportDialog] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.has('code') && params.has('state')
  })
  const [isMultiFlow, setIsMultiFlow] = useState(false)
  const setActivity = useStore((s) => s.setActivity)
  const clearActivitySet = useStore((s) => s.clearActivitySet)
  const navigate = useNavigate()

  function handleSingleSuccess() {
    setIsMultiFlow(false)
    setShowModeDialog(true)
  }

  function handleMultiSuccess() {
    setIsMultiFlow(true)
    setShowModeDialog(true)
  }

  function handleCancel() {
    if (isMultiFlow) {
      clearActivitySet()
    } else {
      setActivity(null as never)
    }
    setShowModeDialog(false)
  }

  function handleModeChosen() {
    setShowModeDialog(false)
    navigate(isMultiFlow ? '/editor/multi' : '/editor')
  }

  return (
    <div className="min-h-screen overflow-y-auto">
      <TopNav />
      <main className="max-w-4xl mx-auto px-6 py-20 flex flex-col items-center">
        {/* Hero */}
        <div className="text-center mb-10">
          <p className="font-headline text-[13px] tracking-[0.2em] text-on-surface-variant mb-4 uppercase">
            YOUR TRAIL. YOUR SPEED. YOUR SNAP.
          </p>
          <h1 className="font-headline font-bold text-5xl md:text-6xl text-on-surface leading-tight mb-8">
            Transform your trails into<br />
            shareable <span className="text-primary">art</span>
          </h1>
        </div>

        {/* Mode Toggle */}
        <ModeToggle />

        {/* Sport Type */}
        <div className="mb-6 w-full max-w-[480px]">
          <SportTypeSelector />
        </div>

        {/* Upload */}
        <div className="mb-16 w-full flex justify-center">
          <UploadZone
            onSuccess={handleSingleSuccess}
            onMultiSuccess={handleMultiSuccess}
            onOpenThirdParty={() => setShowImportDialog(true)}
          />
        </div>

        {/* Presets */}
        <PresetCards onSuccess={() => navigate('/editor')} />
      </main>

      {/* Bottom glow bar */}
      <div className="fixed bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />

      {/* Mode selection dialog */}
      <EditorModeDialog
        open={showModeDialog}
        onClose={handleCancel}
        onChosen={handleModeChosen}
      />
      <ThirdPartyImportDialog
        open={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onSingleSuccess={() => {
          setShowImportDialog(false)
          handleSingleSuccess()
        }}
        onMultiSuccess={() => {
          setShowImportDialog(false)
          handleMultiSuccess()
        }}
      />
    </div>
  )
}
