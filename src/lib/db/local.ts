import Dexie, { type Table } from 'dexie'
import type { ActivityData } from '../../types/activity'
import type { DesignSnapshot } from '../../store/history'

/**
 * Local-first persistence layer (Phase 1).
 *
 * Two stores:
 *   - `activities` — one row per uploaded GPX/FIT/TCX. Keyed by SHA-256 of the
 *     file bytes so re-uploading the same file is idempotent.
 *   - `cards` — design snapshots. Many cards may belong to one activity (each
 *     user "session" / fresh template choice spawns a new card; subsequent edits
 *     update the same card).
 *
 * Phase 2 will layer cloud sync on top of this same shape.
 */

export interface ActivityRecord {
  /** Content hash (sha-256, hex). Stable across re-uploads. */
  id: string
  fileName: string
  /** Lowercase extension: 'gpx' | 'fit' | 'tcx'. */
  ext: string
  /** Raw file bytes — re-parsed lazily when the activity is reopened. */
  rawBlob: Blob
  /** Cached parsed payload so re-open is instant. */
  parsed: ActivityData
  /** Sport hint copied from parsed.sportHint, for grid filtering. */
  sportType: string | null
  /** ISO timestamp (start of activity). */
  startTime: string | null
  /** Distance in metres, denormalised for grid sort. */
  distanceM: number
  /** Duration in seconds. */
  durationS: number
  /** Elevation gain in metres. */
  ascentM: number
  /** Trail thumbnail as a data: URL (synthesised polyline SVG). */
  thumbnailDataUrl: string | null
  /** epoch ms */
  createdAt: number
  /** epoch ms — touched whenever the activity is opened in the editor. */
  lastOpenedAt: number
  /** Phase 2: populated after cloud sync. */
  cloudId: string | null
}

export interface CardRecord {
  id: string                  // uuid
  activityId: string          // FK → ActivityRecord.id
  /** Serialized design state — superset of DesignSnapshot. */
  design: SerializedDesign
  /** PNG dataURL captured on last export, or null if user hasn't exported yet. */
  thumbnailDataUrl: string | null
  updatedAt: number
  cloudId: string | null
}

/**
 * What gets stored in `cards.design`. Extends the in-memory undo/redo
 * snapshot with template/widget visibility + canvas size, so a card can be
 * fully restored without consulting any other store slice.
 */
export interface SerializedDesign extends DesignSnapshot {
  canvasSize: { preset: string; width: number; height: number }
  fontColor: string | null
  mapOpacity: number
  kmMarkers: boolean
  gradientEncoding: 'none' | 'speed' | 'elevation' | 'heartRate'
  editorMode: 'map' | 'photo'
}

class TrailSnapDB extends Dexie {
  activities!: Table<ActivityRecord, string>
  cards!: Table<CardRecord, string>

  constructor() {
    super('trailsnap')
    this.version(1).stores({
      // Index `lastOpenedAt` for "most recent first" history listing.
      activities: 'id, lastOpenedAt, sportType, startTime',
      cards: 'id, activityId, updatedAt',
    })
  }
}

export const db = new TrailSnapDB()

// ---------------------------------------------------------------------------
// Activity CRUD
// ---------------------------------------------------------------------------

export async function saveActivity(record: Omit<ActivityRecord, 'createdAt' | 'lastOpenedAt' | 'cloudId'>): Promise<ActivityRecord> {
  const existing = await db.activities.get(record.id)
  const now = Date.now()
  if (existing) {
    // Re-upload of the same file: just bump the recency marker.
    const updated: ActivityRecord = { ...existing, lastOpenedAt: now }
    await db.activities.put(updated)
    return updated
  }
  const full: ActivityRecord = {
    ...record,
    createdAt: now,
    lastOpenedAt: now,
    cloudId: null,
  }
  await db.activities.put(full)
  return full
}

export async function getActivity(id: string): Promise<ActivityRecord | undefined> {
  return db.activities.get(id)
}

export async function touchActivity(id: string): Promise<void> {
  await db.activities.update(id, { lastOpenedAt: Date.now() })
}

export async function listActivities(limit = 60): Promise<ActivityRecord[]> {
  return db.activities.orderBy('lastOpenedAt').reverse().limit(limit).toArray()
}

export async function deleteActivity(id: string): Promise<void> {
  await db.transaction('rw', db.activities, db.cards, async () => {
    await db.activities.delete(id)
    await db.cards.where('activityId').equals(id).delete()
  })
}

// ---------------------------------------------------------------------------
// Card CRUD
// ---------------------------------------------------------------------------

export async function upsertCard(card: CardRecord): Promise<void> {
  await db.cards.put(card)
}

export async function getCard(id: string): Promise<CardRecord | undefined> {
  return db.cards.get(id)
}

export async function getLatestCardForActivity(activityId: string): Promise<CardRecord | undefined> {
  // Dexie can't do compound index sort here; small N (cards per activity) so
  // .toArray + sort is cheap.
  const all = await db.cards.where('activityId').equals(activityId).toArray()
  if (all.length === 0) return undefined
  return all.sort((a, b) => b.updatedAt - a.updatedAt)[0]
}

// ---------------------------------------------------------------------------
// Hashing
// ---------------------------------------------------------------------------

/**
 * SHA-256 of file bytes, hex-encoded.
 * Deterministic across re-uploads of the same file → idempotent inserts.
 */
export async function hashFile(file: File | Blob): Promise<string> {
  const buf = await file.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buf)
  const bytes = new Uint8Array(digest)
  let hex = ''
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0')
  }
  return hex
}
