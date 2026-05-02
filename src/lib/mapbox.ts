import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

const rawToken = (import.meta.env.VITE_MAPBOX_TOKEN as string | undefined)?.trim()
export const mapboxTokenConfigured = !!rawToken && rawToken.startsWith('pk.')
if (mapboxTokenConfigured) mapboxgl.accessToken = rawToken

export { mapboxgl }
export default mapboxgl
