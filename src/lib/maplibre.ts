import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

/**
 * We rely on local/self-hosted style specs in this app, so no provider token
 * is required for baseline map rendering.
 */
export const mapEngineConfigured = true

export default maplibregl
