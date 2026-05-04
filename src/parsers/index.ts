import type { ActivityData } from '../types/activity'
import { SUPPORTED_EXTENSIONS } from '../lib/constants'
import type { ParseOptions } from './options'

export async function parseFile(file: File, options: ParseOptions = {}): Promise<ActivityData> {
  const ext = file.name.split('.').pop()?.toLowerCase()

  if (!ext || !SUPPORTED_EXTENSIONS.includes(ext)) {
    throw new Error(`Unsupported file format: .${ext || '???'}. Supported: ${SUPPORTED_EXTENSIONS.join(', ')}`)
  }

  switch (ext) {
    case 'gpx': {
      const { parseGPX } = await import('./gpx')
      const text = await file.text()
      return parseGPX(text, file.name, options)
    }
    case 'tcx': {
      const { parseTCX } = await import('./tcx')
      const text = await file.text()
      return parseTCX(text, file.name, options)
    }
    case 'fit': {
      const { parseFIT } = await import('./fit')
      const buffer = await file.arrayBuffer()
      return await parseFIT(buffer, file.name)
    }
    case 'kml': {
      const { parseKML } = await import('./kml')
      const text = await file.text()
      return parseKML(text, file.name, options)
    }
    case 'xml': {
      const { parseAppleHealthXML } = await import('./applehealth')
      const text = await file.text()
      return parseAppleHealthXML(text, file.name)
    }
    default:
      throw new Error(`Unsupported file format: .${ext}`)
  }
}
