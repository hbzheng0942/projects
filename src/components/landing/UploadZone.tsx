import { useState } from 'react'
import { useFileUpload } from '../../hooks/useFileUpload'
import { useStore } from '../../store'

interface UploadZoneProps {
  onSuccess?: () => void
  onMultiSuccess?: () => void
  onOpenThirdParty?: () => void
}

export function UploadZone({ onSuccess, onMultiSuccess, onOpenThirdParty }: UploadZoneProps = {}) {
  const { handleDrop, handleDragOver, handleClick } = useFileUpload({ onSuccess, onMultiSuccess })
  const [isDragging, setIsDragging] = useState(false)
  const isLoading = useStore((s) => s.isLoading)
  const parseError = useStore((s) => s.parseError)
  const parseProgress = useStore((s) => s.parseProgress)
  const uploadMode = useStore((s) => s.uploadMode)

  const progressText = parseProgress
    ? `Parsing ${parseProgress.done}/${parseProgress.total}...`
    : 'Parsing...'
  const progressPct =
    parseProgress && parseProgress.total > 0
      ? Math.round((parseProgress.done / parseProgress.total) * 100)
      : null

  return (
    <div className="w-full max-w-[480px] mx-auto">
      <div
        onDrop={(e) => {
          setIsDragging(false)
          handleDrop(e)
        }}
        onDragOver={handleDragOver}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onClick={handleClick}
        className={`
          h-[200px] bg-surface-container-low border-2 border-dashed rounded-xl
          flex flex-col items-center justify-center group cursor-pointer
          transition-all relative overflow-hidden
          ${isDragging ? 'border-primary/70 bg-primary/5' : 'border-outline-variant hover:border-primary/50'}
        `}
      >
        <div className="absolute inset-0 bg-primary opacity-0 group-hover:opacity-[0.02] transition-opacity" />

        {isLoading ? (
          <div className="flex flex-col items-center gap-3 w-2/3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-on-surface-variant font-headline">{progressText}</p>
            {progressPct !== null && (
              <div className="w-full h-1 rounded-full bg-surface-container overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="bg-primary/10 p-4 rounded-full mb-4">
              <span className="material-symbols-outlined text-primary text-3xl">upload_file</span>
            </div>
            <p className="font-headline text-on-surface font-medium">
              {uploadMode === 'multi'
                ? 'Drag up to 100 FIT / GPX / TCX / KML / XML files'
                : 'Drag FIT / GPX / TCX / KML / XML file here'}
            </p>
            <p className="text-[12px] text-on-surface-variant mt-2 font-headline uppercase tracking-wider">
              Or click to browse
            </p>
            <p className="text-[11px] text-on-surface-variant/50 mt-3 font-headline tracking-wider">
              .fit &nbsp; .gpx &nbsp; .tcx &nbsp; .kml &nbsp; .xml
            </p>
          </>
        )}
      </div>

      {parseError && (
        <div className="mt-4 p-3 rounded-md bg-error-container/20 border border-error/30 text-error text-sm font-headline">
          {parseError}
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onOpenThirdParty?.()
          }}
          className="px-4 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary/50 text-on-surface font-headline text-sm transition-colors"
        >
          Import from Platform
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            handleClick()
          }}
          className="px-4 py-2.5 rounded-lg bg-primary text-on-primary font-headline text-sm font-bold hover:brightness-110 transition-all"
        >
          Browse Local Files
        </button>
      </div>
    </div>
  )
}
