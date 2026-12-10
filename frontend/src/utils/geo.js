
export const DEFAULT_MAP_CENTER = [32.2994, -9.2372]

// Build a GeoJSON Point payload: longitude FIRST, latitude SECOND
export const toGeoJSONPoint = (lat, lng) => ({
    type: 'Point',
    coordinates: [Number(Number(lng).toFixed(6)), Number(Number(lat).toFixed(6))]
})

// Extract { lat, lng } from a backend GeoJSON Point
export const fromGeoJSONPoint = (location) => {
    const coords = location?.coordinates
    if (!Array.isArray(coords) || coords.length !== 2) return null

    const [lng, lat] = coords
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

    return { lat, lng }
}

// Format GeoJSON coordinates as "32.2994° N, 9.2372° W"
export const formatCoordinates = (location) => {
    const point = fromGeoJSONPoint(location)
    if (!point) return '—'


    const latDir = point.lat >= 0 ? 'N' : 'S'

    
    const lngDir = point.lng >= 0 ? 'E' : 'W'

    return `${Math.abs(point.lat).toFixed(4)}° ${latDir}, ${Math.abs(point.lng).toFixed(4)}° ${lngDir}`
}
