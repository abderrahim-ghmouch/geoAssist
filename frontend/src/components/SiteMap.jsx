import { useEffect, useState } from "react"
import L from "leaflet"
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet"
import "leaflet/dist/leaflet.css"

import { DEFAULT_MAP_CENTER, fromGeoJSONPoint, formatCoordinates } from "../utils/geo"

const selectedMarkerIcon = L.divIcon({
    className: "geo-marker geo-marker-selected",
    html: '<span class="geo-marker-ring"><span class="geo-marker-dot"></span></span>',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -20]
})

const siteMarkerIcon = L.divIcon({
    className: "geo-marker geo-marker-site",
    html: '<span class="geo-marker-site-dot"></span>',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -10]
})

function MapClickHandler({ onSelect, disabled }) {
    useMapEvents({
        click(event) {
            if (disabled || !onSelect) return
            onSelect({
                lat: Number(event.latlng.lat.toFixed(6)),
                lng: Number(event.latlng.lng.toFixed(6))
            })
        }
    })
    return null
}

function MapViewUpdater({ center, zoom }) {
    const map = useMap()

    useEffect(() => {
        if (!center) return
        map.setView(center, zoom ?? map.getZoom(), { animate: true })
    }, [map, center, zoom])

    return null
}

export default function SiteMap({
    selectedPosition = null,
    onSelect = null,
    sites = [],
    excludeSiteId = null,
    disabled = false,
    center = null,
    zoom = 13,
    height = 280,
    showGeolocate = false
}) {
    const [geoCenter, setGeoCenter] = useState(null)
    const [locating, setLocating] = useState(false)
    const [geoError, setGeoError] = useState('')

    const visibleSites = sites.filter(
        (site) => site._id !== excludeSiteId && fromGeoJSONPoint(site.location) !== null
    )

    const initialCenter =
        center ??
        (selectedPosition ? [selectedPosition.lat, selectedPosition.lng] : null) ??
        (visibleSites.length > 0
            ? (() => {
                const first = fromGeoJSONPoint(visibleSites[0].location)
                return [first.lat, first.lng]
            })()
            : DEFAULT_MAP_CENTER)

    const activeCenter = geoCenter ?? center ?? (selectedPosition ? [selectedPosition.lat, selectedPosition.lng] : null)

    const handleGeolocate = () => {
        if (!navigator.geolocation) {
            setGeoError('Geolocation is not supported by your browser.')
            return
        }

        setGeoError('')
        setLocating(true)

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = Number(pos.coords.latitude.toFixed(6))
                const lng = Number(pos.coords.longitude.toFixed(6))
                setGeoCenter([lat, lng])
                if (onSelect && !disabled) {
                    onSelect({ lat, lng })
                }
                setLocating(false)
            },
            () => {
                setGeoError('Unable to retrieve your current location.')
                setLocating(false)
            },
            { enableHighAccuracy: true, timeout: 8000 }
        )
    }

    const interactive = Boolean(onSelect) && !disabled

    return (
        <div className={`site-map-shell ${interactive ? 'is-interactive' : ''} ${disabled ? 'is-locked' : ''}`}>
            {showGeolocate && !disabled && (
                <div className="site-map-toolbar">
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handleGeolocate}
                        disabled={locating}
                    >
                        {locating ? 'Locating…' : 'Use my location'}
                    </button>
                    {selectedPosition && (
                        <span className="map-coords-pill">
                            {formatCoordinates({
                                type: 'Point',
                                coordinates: [selectedPosition.lng, selectedPosition.lat]
                            })}
                        </span>
                    )}
                </div>
            )}

            <div className="site-map-frame" style={{ height }}>
                <MapContainer
                    center={initialCenter}
                    zoom={zoom}
                    scrollWheelZoom={true}
                    className="site-map-canvas"
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <MapClickHandler onSelect={onSelect} disabled={disabled} />
                    {activeCenter && <MapViewUpdater center={activeCenter} zoom={zoom} />}

                    {visibleSites.map((site) => {
                        const point = fromGeoJSONPoint(site.location)
                        return (
                            <Marker
                                key={site._id}
                                position={[point.lat, point.lng]}
                                icon={siteMarkerIcon}
                            >
                                <Popup>
                                    <div className="map-popup">
                                        <strong>{site.nom}</strong>
                                        <span>{site.adresse}</span>
                                        {site.secteur?.code && (
                                            <span className="map-popup-meta">
                                                {site.secteur.libelle} ({site.secteur.code})
                                            </span>
                                        )}
                                        <span className="map-popup-meta">
                                            {formatCoordinates(site.location)}
                                        </span>
                                    </div>
                                </Popup>
                            </Marker>
                        )
                    })}

                    {selectedPosition && (
                        <Marker
                            position={[selectedPosition.lat, selectedPosition.lng]}
                            icon={selectedMarkerIcon}
                        >
                            <Popup>
                                <div className="map-popup">
                                    <strong>Selected position</strong>
                                    <span className="map-popup-meta">
                                        Lat {selectedPosition.lat.toFixed(5)}, Lng {selectedPosition.lng.toFixed(5)}
                                    </span>
                                </div>
                            </Popup>
                        </Marker>
                    )}
                </MapContainer>
            </div>

            {geoError && <p className="field-error" role="alert">{geoError}</p>}
        </div>
    )
}
