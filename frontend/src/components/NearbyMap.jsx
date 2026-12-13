import { useEffect } from "react"
import L from "leaflet"
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet"
import "leaflet/dist/leaflet.css"

import { DEFAULT_MAP_CENTER, fromGeoJSONPoint, formatCoordinates } from "../utils/geo"
import { formatDistanceKm } from "../utils/interventions"

const technicianIcon = L.divIcon({
    className: "geo-marker geo-marker-tech",
    html: '<span class="tech-self-marker"><span class="tech-self-dot"></span><span class="tech-self-label">Vous</span></span>',
    iconSize: [74, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14]
})

const createNumberedIcon = (number, highlighted) =>
    L.divIcon({
        className: `geo-marker geo-marker-numbered ${highlighted ? 'is-highlighted' : ''}`,
        html: `<span class="numbered-pin">${number}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14]
    })

function RadiusFitUpdater({ center, radiusKm }) {
    const map = useMap()

    useEffect(() => {
        if (!center) return
        const circleBounds = L.latLng(center[0], center[1]).toBounds(radiusKm * 2000)
        map.fitBounds(circleBounds, { padding: [24, 24], maxZoom: 15 })
    }, [map, center, radiusKm])

    return null
}

export default function NearbyMap({
    technicianLocation,
    locationUpdatedText = '',
    radiusKm = 5,
    interventions = [],
    highlightedId = null,
    onSelectIntervention = null
}) {
    const techPoint = fromGeoJSONPoint(technicianLocation)
    const center = techPoint ? [techPoint.lat, techPoint.lng] : DEFAULT_MAP_CENTER

    return (
        <div className="nearby-map-card">
            <div className="site-map-frame nearby-map-frame">
                <MapContainer
                    center={center}
                    zoom={13}
                    scrollWheelZoom={true}
                    className="site-map-canvas"
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {techPoint && (
                        <>
                            <RadiusFitUpdater center={[techPoint.lat, techPoint.lng]} radiusKm={radiusKm} />

                            <Circle
                                center={[techPoint.lat, techPoint.lng]}
                                radius={radiusKm * 1000}
                                pathOptions={{
                                    color: '#2563eb',
                                    weight: 1.5,
                                    dashArray: '6 6',
                                    fillColor: '#2563eb',
                                    fillOpacity: 0.08
                                }}
                            />

                            <Marker position={[techPoint.lat, techPoint.lng]} icon={technicianIcon}>
                                <Popup>
                                    <div className="map-popup">
                                        <strong>Votre position</strong>
                                        <span className="map-popup-meta">
                                            {formatCoordinates(technicianLocation)}
                                        </span>
                                    </div>
                                </Popup>
                            </Marker>
                        </>
                    )}

                    {interventions.map((inv, index) => {
                        const pt = fromGeoJSONPoint(inv.location)
                        if (!pt) return null

                        return (
                            <Marker
                                key={inv._id}
                                position={[pt.lat, pt.lng]}
                                icon={createNumberedIcon(index + 1, highlightedId === inv._id)}
                                eventHandlers={{
                                    click: () => onSelectIntervention?.(inv._id)
                                }}
                            >
                                <Popup>
                                    <div className="map-popup">
                                        <strong>{inv.reference} — {inv.titre}</strong>
                                        <span>{inv.site?.nom ?? '—'}</span>
                                        <span className="map-popup-meta">
                                            Distance : {formatDistanceKm(inv.distanceKm)}
                                        </span>
                                    </div>
                                </Popup>
                            </Marker>
                        )
                    })}
                </MapContainer>

                <div className="nearby-map-overlays">
                    <div className="nearby-map-legend">
                        <span><i className="legend-self-dot" /> Votre position</span>
                        <span><i className="legend-num-badge">1</i> Demande à proximité</span>
                    </div>

                    {techPoint && (
                        <div className="nearby-map-coords">
                            {formatCoordinates(technicianLocation)}
                            {locationUpdatedText && ` · ${locationUpdatedText}`}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
