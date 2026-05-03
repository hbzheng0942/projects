import { useState, useCallback } from 'react'
import { useStore } from '../store'
import { supabase } from '../lib/supabase'
import { serializeDesign, serializeMultiDesign } from '../lib/cloud/serialize'
import { uploadActivityBlob, upsertActivity } from '../lib/cloud/activities'
import { upsertCard, getCardById } from '../lib/cloud/cards'

function defaultTitleSingle(fileName: string): string {
  return fileName.replace(/\.(gpx|fit|tcx|kml)$/i, '')
}

function defaultTitleMulti(count: number): string {
  return `Multi-Activity (${count})`
}

export function useSaveDraft() {
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const saveDraft = useCallback(async () => {
    setIsSaving(true)
    setSaveError(null)
    setSaveSuccess(false)

    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const user = sessionData.session?.user
      if (!user) throw new Error('not-signed-in')
      await supabase.rpc('refresh_my_membership')

      const state = useStore.getState()
      const isMulti = !!state.activitySet && state.activitySet.activities.length > 0

      // Resolve existing card (so we keep its title/thumbnail/status if exported).
      const existing = state.currentCardId ? await getCardById(state.currentCardId) : null
      const cardId = existing?.id ?? crypto.randomUUID()

      let activityIds: string[]
      let title: string
      let design: ReturnType<typeof serializeDesign> | ReturnType<typeof serializeMultiDesign>
      let kind: 'single' | 'multi'

      if (isMulti) {
        const set = state.activitySet!
        const uploaded: string[] = []
        for (const r of set.activities) {
          if (!r.data || r.parseError) continue
          const ext = (r.fileName.split('.').pop() ?? 'gpx').toLowerCase()
          // Prefer the real source File (retained at upload). Skip records without it
          // (i.e. rehydrated from cloud) — their blob is already on storage.
          if (r.file) {
            const blobPath = await uploadActivityBlob(user.id, r.id, ext, r.file)
            await upsertActivity({
              id: r.id,
              userId: user.id,
              fileName: r.fileName,
              ext,
              parsed: r.data,
              blobPath,
            })
          }
          uploaded.push(r.id)
        }
        activityIds = uploaded
        if (activityIds.length === 0) {
          throw new Error('No activities could be saved')
        }
        title = existing?.title ?? defaultTitleMulti(activityIds.length)
        design = serializeMultiDesign(state)
        kind = 'multi'
      } else {
        if (!state.activity || !state.currentFile || !state.currentFileHash) {
          throw new Error('No activity loaded')
        }
        const ext = (state.currentFile.name.split('.').pop() ?? 'gpx').toLowerCase()
        const blobPath = await uploadActivityBlob(
          user.id,
          state.currentFileHash,
          ext,
          state.currentFile,
        )
        await upsertActivity({
          id: state.currentFileHash,
          userId: user.id,
          fileName: state.currentFile.name,
          ext,
          parsed: state.activity,
          blobPath,
        })
        activityIds = [state.currentFileHash]
        title = existing?.title ?? defaultTitleSingle(state.currentFile.name)
        design = serializeDesign(state)
        kind = 'single'
      }

      await upsertCard({
        id: cardId,
        userId: user.id,
        title,
        kind,
        status: existing?.status ?? 'draft',
        activityIds,
        design,
        thumbnailUrl: existing?.thumbnail_url ?? null,
      })

      useStore.getState().setCurrentCardId(cardId)

      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2500)
    } catch (err) {
      if (err instanceof Error && err.message === 'not-signed-in') throw err
      const msg = err instanceof Error ? err.message : 'Save failed'
      setSaveError(msg)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return { isSaving, saveError, saveSuccess, saveDraft }
}
