import { supabase } from '../supabase'
import type { ActivityData } from '../../types/activity'

export interface ActivityRow {
  id: string
  user_id: string
  file_name: string
  ext: string
  sport_type: string | null
  start_time: string | null
  distance_m: number | null
  duration_s: number | null
  ascent_m: number | null
  blob_path: string
  thumbnail_url: string | null
  created_at: string
  last_opened_at: string
}

const BLOB_BUCKET = 'activity-blobs'

export async function uploadActivityBlob(
  userId: string,
  activityId: string,
  ext: string,
  file: File,
): Promise<string> {
  const path = `${userId}/${activityId}.${ext}`
  const { error } = await supabase.storage.from(BLOB_BUCKET).upload(path, file, {
    upsert: true,
    contentType: file.type || 'application/octet-stream',
  })
  // Blob is content-addressed (hash = activityId), so "already exists" is fine — reuse it.
  if (error && !error.message.includes('already exists') && !error.message.includes('Duplicate')) {
    throw error
  }
  return path
}

export async function downloadActivityBlob(blobPath: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from(BLOB_BUCKET).download(blobPath)
  if (error) throw error
  return data
}

export async function upsertActivity(input: {
  id: string
  userId: string
  fileName: string
  ext: string
  parsed: ActivityData
  blobPath: string
}): Promise<ActivityRow> {
  const { id, userId, fileName, ext, parsed, blobPath } = input
  const row = {
    id,
    user_id: userId,
    file_name: fileName,
    ext,
    sport_type: parsed.sportHint ?? null,
    start_time: parsed.summary.startTime ?? null,
    distance_m: Math.round(parsed.summary.distance ?? 0),
    duration_s: Math.round(parsed.summary.duration ?? 0),
    ascent_m: Math.round(parsed.summary.elevationGain ?? 0),
    blob_path: blobPath,
    last_opened_at: new Date().toISOString(),
  }
  const { data, error } = await supabase
    .from('activities')
    .upsert(row, { onConflict: 'id' })
    .select()
    .single()
  if (error) throw error
  return data as ActivityRow
}

export async function listActivitiesForUser(userId: string): Promise<ActivityRow[]> {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('user_id', userId)
    .order('last_opened_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as ActivityRow[]
}

export async function getActivityById(id: string): Promise<ActivityRow | null> {
  const { data, error } = await supabase.from('activities').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return (data as ActivityRow | null) ?? null
}

export async function touchActivity(id: string): Promise<void> {
  await supabase
    .from('activities')
    .update({ last_opened_at: new Date().toISOString() })
    .eq('id', id)
}
