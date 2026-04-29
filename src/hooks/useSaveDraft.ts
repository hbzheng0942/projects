import { useState, useCallback } from 'react'
import { useStore } from '../store'
import { supabase } from '../lib/supabase'
import { serializeDesign } from '../lib/cloud/serialize'
import { uploadActivityBlob, upsertActivity } from '../lib/cloud/activities'
import { upsertCard, getLatestCardForActivity } from '../lib/cloud/cards'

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

      const { activity, currentFile, currentFileHash, currentCardId } = useStore.getState()
      if (!activity || !currentFile || !currentFileHash) {
        throw new Error('No activity loaded')
      }

      const ext = (currentFile.name.split('.').pop() ?? 'gpx').toLowerCase()
      const blobPath = await uploadActivityBlob(user.id, currentFileHash, ext, currentFile)
      await upsertActivity({
        id: currentFileHash,
        userId: user.id,
        fileName: currentFile.name,
        ext,
        parsed: activity,
        blobPath,
      })

      let cardId = currentCardId
      if (!cardId) {
        const existing = await getLatestCardForActivity(currentFileHash)
        cardId = existing?.id ?? crypto.randomUUID()
      }

      // Preserve an existing thumbnail from a prior export; don't overwrite with null.
      const existingCard = currentCardId
        ? await getLatestCardForActivity(currentFileHash)
        : null
      const thumbnailUrl = existingCard?.thumbnail_url ?? null

      await upsertCard({
        id: cardId,
        userId: user.id,
        activityId: currentFileHash,
        design: serializeDesign(useStore.getState()),
        thumbnailUrl,
      })

      useStore.getState().setCurrentCardId(cardId)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2500)
    } catch (err) {
      if (err instanceof Error && err.message === 'not-signed-in') {
        throw err // re-throw so caller can open sign-in modal
      }
      const msg = err instanceof Error ? err.message : 'Save failed'
      setSaveError(msg)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return { isSaving, saveError, saveSuccess, saveDraft }
}
