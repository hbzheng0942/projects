import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

const token = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
if (token) mapboxgl.accessToken = token

export { mapboxgl }
export default mapboxgl
