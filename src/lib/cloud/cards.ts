import { supabase } from '../supabase'
import { dataUrlToBlob, downscaleDataUrl } from './serialize'
import type { SerializedDesign } from './serialize'

export interface CardRow {
  id: string
  user_id: string
  activity_id: string
  design_json: SerializedDesign
  thumbnail_url: string | null
  updated_at: string
}

const THUMB_BUCKET = 'card-thumbnails'

/**
 * Compresses a full-resolution export dataURL to a grid-friendly thumbnail and
 * uploads it to public Storage. Returns the public URL.
 */
export async function uploadCardThumbnail(cardId: string, fullDataUrl: string, userId: string): Promise<string> {
  const thumbDataUrl = await downscaleDataUrl(fullDataUrl, 512)
  const blob = dataUrlToBlob(thumbDataUrl)
  const path = `${userId}/${cardId}.jpg`
  const { error } = await supabase.storage.from(THUMB_BUCKET).upload(path, blob, {
    upsert: true,
    contentType: 'image/jpeg',
    cacheControl: '3600',
  })
  if (error) throw error
  const { data } = supabase.storage.from(THUMB_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

export async function upsertCard(input: {
  id: string
  userId: string
  activityId: string
  design: SerializedDesign
  thumbnailUrl: string | null
}): Promise<CardRow> {
  const row = {
    id: input.id,
    user_id: input.userId,
    activity_id: input.activityId,
    design_json: input.design,
    thumbnail_url: input.thumbnailUrl,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await supabase
    .from('cards')
    .upsert(row, { onConflict: 'id' })
    .select()
    .single()
  if (error) throw error
  return data as CardRow
}

export async function getLatestCardForActivity(activityId: string): Promise<CardRow | null> {
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('activity_id', activityId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return (data as CardRow | null) ?? null
}

/** Returns the latest card for each activity, keyed by activity_id. */
export async function listLatestCardsForUser(userId: string): Promise<Record<string, CardRow>> {
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) throw error
  const map: Record<string, CardRow> = {}
  for (const row of (data ?? []) as CardRow[]) {
    if (!map[row.activity_id]) map[row.activity_id] = row
  }
  return map
}
