import { parseFile } from '../parsers'
import type { ActivityData } from '../types/activity'

type SampleAsset = {
  url: string
  fileName: string
  type: string
}

const SINGLE_SAMPLE: SampleAsset = {
  url: '/sample-data/sample.fit',
  fileName: 'trailsnap-sample.fit',
  type: 'application/octet-stream',
}

const EXTRA_MULTI_SAMPLE: SampleAsset = {
  url: '/sample-data/sample-ride.gpx',
  fileName: 'trailsnap-sample-ride.gpx',
  type: 'application/gpx+xml',
}

async function fetchSampleAsset(asset: SampleAsset): Promise<File> {
  const response = await fetch(asset.url, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Sample data request failed: ${response.status}`)
  }

  const blob = await response.blob()
  return new File([blob], asset.fileName, { type: asset.type })
}

export function fetchSampleActivityFile(): Promise<File> {
  return fetchSampleAsset(SINGLE_SAMPLE)
}

export function fetchSampleActivityFiles(): Promise<File[]> {
  return Promise.all([
    fetchSampleAsset(SINGLE_SAMPLE),
    fetchSampleAsset(EXTRA_MULTI_SAMPLE),
  ])
}

export async function fetchSampleActivityPreview(): Promise<{
  file: File
  activity: ActivityData
}> {
  let lastError: unknown

  for (const asset of [SINGLE_SAMPLE, EXTRA_MULTI_SAMPLE]) {
    try {
      const file = await fetchSampleAsset(asset)
      const activity = await parseFile(file)
      return { file, activity }
    } catch (err) {
      lastError = err
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Sample data is unavailable.')
}
