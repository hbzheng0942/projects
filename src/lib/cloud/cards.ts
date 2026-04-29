import { supabase } from '../supabase'
import { dataUrlToBlob, downscaleDataUrl } from './serialize'
import type { SerializedDesign, SerializedMultiDesign } from './serialize'

export type CardKind = 'single' | 'multi'
export type CardStatus = 'draft' | 'exported'

export interface CardRow {
  id: string
  user_id: string
  title: string
  kind: CardKind
  status: CardStatus
  activity_ids: string[]
  design_json: SerializedDesign | SerializedMultiDesign
  thumbnail_url: string | null
  created_at: string
  updated_at: string
}

const THUMB_BUCKET = 'card-thumbnails'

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
  title: string
  kind: CardKind
  status: CardStatus
  activityIds: string[]
  design: SerializedDesign | SerializedMultiDesign
  thumbnailUrl: string | null
}): Promise<CardRow> {
  const row = {
    id: input.id,
    user_id: input.userId,
    title: input.title,
    kind: input.kind,
    status: input.status,
    activity_ids: input.activityIds,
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

export async function getCardById(id: string): Promise<CardRow | null> {
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return (data as CardRow | null) ?? null
}

export async function listCardsForUser(userId: string): Promise<CardRow[]> {
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as CardRow[]
}

export async function renameCard(id: string, title: string): Promise<void> {
  const { error } = await supabase
    .from('cards')
    .update({ title, updated_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

export async function deleteCard(id: string, userId: string): Promise<void> {
  // Best-effort thumbnail removal; ignore errors.
  await supabase.storage.from(THUMB_BUCKET).remove([`${userId}/${id}.jpg`]).catch(() => null)
  const { error } = await supabase.from('cards').delete().eq('id', id)
  if (error) throw error
}
