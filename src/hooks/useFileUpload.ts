import { useCallback } from 'react'
import { useStore } from '../store'
import { parseFile } from '../parsers'
import type { ActivityRecord } from '../types/activitySet'
import { inferMultiActivityType } from '../lib/sportType'
import {
  saveActivity,
  hashFile,
  getLatestCardForActivity,
  upsertCard,
  type CardRecord,
} from '../lib/db/local'
import { serializeDesign, synthesizeTrailThumbnail } from '../lib/db/serializeDesign'

interface UseFileUploadOptions {
  /** Called after a file is successfully parsed. Caller decides navigation. */
  onSuccess?: () => void
  /** Called after a multi-file batch is parsed (at least one succeeded). */
  onMultiSuccess?: () => void
}

const ACCEPT = '.gpx,.fit,.tcx'

export function useFileUpload({ onSuccess, onMultiSuccess }: UseFileUploadOptions = {}) {
  const setActivity = useStore((s) => s.setActivity)
  const setLoading = useStore((s) => s.setLoading)
  const setParseError = useStore((s) => s.setParseError)
  const setActivitySet = useStore((s) => s.setActivitySet)
  const addActivitiesToSet = useStore((s) => s.addActivitiesToSet)
  const setParseProgress = useStore((s) => s.setParseProgress)
  const uploadMode = useStore((s) => s.uploadMode)
  const sportType = useStore((s) => s.sportType)

  // Single-file: unchanged behavior + IndexedDB persistence (Phase 1).
  const handleFile = useCallback(
    async (file: File) => {
      setLoading(true)
      setParseError(null)
      try {
        const data = await parseFile(file)
        setActivity(data)
        // setActivity above resets the design state to defaults — capture
        // those defaults as the initial card snapshot below.
        try {
          const id = await hashFile(file)
          const ext = (file.name.split('.').pop() ?? 'gpx').toLowerCase()
          const thumbnailDataUrl = synthesizeTrailThumbnail(data)
          const activityRec = await saveActivity({
            id,
            fileName: file.name,
            ext,
            rawBlob: file,
            parsed: data,
            sportType: data.sportHint ?? null,
            startTime: data.summary.startTime ?? null,
            distanceM: data.summary.distance,
            durationS: data.summary.duration,
            ascentM: data.summary.elevationGain,
            thumbnailDataUrl,
          })

          // If a card already exists for this activity (re-upload), reuse it
          // so the user lands back on their previous design.
          let card = await getLatestCardForActivity(activityRec.id)
          if (!card) {
            const initial: CardRecord = {
              id: crypto.randomUUID(),
              activityId: activityRec.id,
              design: serializeDesign(useStore.getState()),
              thumbnailDataUrl: null,
              updatedAt: Date.now(),
              cloudId: null,
            }
            await upsertCard(initial)
            card = initial
          }
          useStore.getState().setCurrentIds(activityRec.id, card.id)
        } catch (dbErr) {
          // History persistence is best-effort — don't block the editor flow
          // if IndexedDB is unavailable (private mode, quota exceeded, etc.).
          console.warn('[trailsnap] failed to save activity history:', dbErr)
        }
        onSuccess?.()
      } catch (err) {
        setParseError(err instanceof Error ? err.message : 'Failed to parse file')
        setLoading(false)
      }
    },
    [onSuccess, setActivity, setLoading, setParseError],
  )

  // Multi-file: parallel parse, errored files retained in the set.
  // `options.append` merges into the existing ActivitySet rather than replacing.
  const handleFiles = useCallback(
    async (files: File[], options: { append?: boolean } = {}) => {
      if (files.length === 0) return
      setParseError(null)
      setLoading(true)
      setParseProgress({ done: 0, total: files.length })

      let done = 0
      const results = await Promise.all(
        files.map(async (file) => {
          const id = `${file.name}-${file.size}-${file.lastModified}`
          try {
            const data = await parseFile(file)
            done += 1
            setParseProgress({ done, total: files.length })
            const record: ActivityRecord = {
              id,
              fileName: file.name,
              data,
              activityType: inferMultiActivityType(data.sportHint, sportType),
              startTime: data.summary.startTime || new Date(file.lastModified).toISOString(),
            }
            return record
          } catch (err) {
            done += 1
            setParseProgress({ done, total: files.length })
            const record: ActivityRecord = {
              id,
              fileName: file.name,
              data: null,
              activityType: 'other',
              startTime: new Date(file.lastModified).toISOString(),
              parseError: err instanceof Error ? err.message : 'Parse failed',
            }
            return record
          }
        }),
      )

      const anySuccess = results.some((r) => !r.parseError && r.data)
      if (!anySuccess) {
        setParseError(`All ${files.length} file(s) failed to parse.`)
        setLoading(false)
        setParseProgress(null)
        return
      }

      if (options.append) {
        addActivitiesToSet(results)
      } else {
        setActivitySet(results)
      }
      setLoading(false)
      setParseProgress(null)
      onMultiSuccess?.()
    },
    [
      onMultiSuccess,
      setActivitySet,
      addActivitiesToSet,
      setLoading,
      setParseError,
      setParseProgress,
      sportType,
    ],
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const files = Array.from(e.dataTransfer.files)
      if (files.length === 0) return
      if (uploadMode === 'single') {
        if (files.length > 1) {
          setParseError('Switch to Multi-Activity mode to upload multiple files.')
          return
        }
        handleFile(files[0])
      } else {
        const capped = files.slice(0, 100)
        handleFiles(capped)
      }
    },
    [handleFile, handleFiles, uploadMode, setParseError],
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
  }, [])

  const handleClick = useCallback(() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = ACCEPT
    input.multiple = uploadMode === 'multi'
    input.onchange = (e) => {
      const files = Array.from((e.target as HTMLInputElement).files ?? [])
      if (files.length === 0) return
      if (uploadMode === 'single') handleFile(files[0])
      else handleFiles(files.slice(0, 100))
    }
    input.click()
  }, [handleFile, handleFiles, uploadMode])

  return { handleFile, handleFiles, handleDrop, handleDragOver, handleClick }
}
