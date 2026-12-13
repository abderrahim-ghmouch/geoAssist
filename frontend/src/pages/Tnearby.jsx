import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import {
    getNearbyInterventions,
    claimIntervention
} from "../services/interventionService"
import {
    getTechnicianDashboard,
    updateTechnicianAvailability
} from "../services/technicianService"
import { getErrorMessage } from "../services/api"

import NearbyMap from "../components/NearbyMap"
import { LoadingState, EmptyState, ErrorState } from "../components/PageState"

import { fromGeoJSONPoint } from "../utils/geo"
import { formatDistanceKm, formatRelativeTime } from "../utils/interventions"

export default function Tnearby() {

    const navigate = useNavigate()

    const [radiusInput, setRadiusInput] = useState(5)
    const [debouncedRadius, setDebouncedRadius] = useState(5)

    const [profile, setProfile] = useState(null)
    const [activeMission, setActiveMission] = useState(null)
    const [interventions, setInterventions] = useState([])

    const [loading, setLoading] = useState(true)
    const [fetchedKey, setFetchedKey] = useState('')
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    const [highlightedId, setHighlightedId] = useState(null)
    const [claimingId, setClaimingId] = useState(null)
    const [claimError, setClaimError] = useState('')
    const [togglingAvail, setTogglingAvail] = useState(false)

    // Debounce slider movement (200ms) so dragging between 0.1 and 50 km feels smooth
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedRadius(radiusInput)
        }, 200)

        return () => clearTimeout(timer)
    }, [radiusInput])

    // Initial check of technician availability, location & active mission
    useEffect(() => {
        let ignore = false

        getTechnicianDashboard()
            .then((res) => {
                if (ignore) return
                setProfile(res.data.technician)
                setActiveMission(res.data.activeMission)
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                setError(getErrorMessage(err, 'Impossible de charger votre profil technicien.'))
            })
            .finally(() => {
                if (!ignore) setLoading(false)
            })

        return () => { ignore = true }
    }, [reloadKey])

    const hasPosition = Boolean(fromGeoJSONPoint(profile?.location))
    const canSearch = Boolean(profile?.isAvailable && hasPosition && !activeMission)
    const currentSearchKey = `${debouncedRadius}-${reloadKey}`
    const searching = canSearch && fetchedKey !== currentSearchKey
    const visibleInterventions = canSearch ? interventions : []

    // Execute $geoNear search whenever prerequisites are satisfied and radius changes
    useEffect(() => {
        if (!canSearch) return

        let ignore = false

        getNearbyInterventions(debouncedRadius)
            .then((res) => {
                if (ignore) return
                setInterventions(res.data?.interventions ?? [])
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                setError(getErrorMessage(err, 'Impossible de rechercher les interventions à proximité.'))
            })
            .finally(() => {
                if (!ignore) setFetchedKey(`${debouncedRadius}-${reloadKey}`)
            })

        return () => { ignore = true }
    }, [canSearch, debouncedRadius, reloadKey])

    const handleEnableAvailability = async () => {
        setTogglingAvail(true)
        try {
            const res = await updateTechnicianAvailability(true)
            setProfile(res.data.technician)
        } catch (err) {
            setError(getErrorMessage(err, 'Impossible d’activer votre disponibilité.'))
        } finally {
            setTogglingAvail(false)
        }
    }

    const handleClaim = async (id) => {
        setClaimError('')
        setClaimingId(id)

        try {
            await claimIntervention(id)
            navigate(`/interventions/${id}`)
        } catch (err) {
            setClaimError(getErrorMessage(err, 'Impossible de prendre en charge cette intervention.'))
            setReloadKey((k) => k + 1)
        } finally {
            setClaimingId(null)
        }
    }

    const formattedRadius = radiusInput.toFixed(1).replace('.', ',')

    return (
        <>
            <header className="page-header">
                <div>
                    <h1>Interventions à proximité</h1>
                    <p className="muted">
                        {canSearch
                            ? `${visibleInterventions.length} demande${visibleInterventions.length !== 1 ? 's' : ''} dans un rayon de ${formattedRadius} km · triées par distance croissante`
                            : 'Recherche géospatiale des demandes ouvertes autour de vous'}
                    </p>
                </div>

                <div className="radius-control">
                    <label htmlFor="nearby-radius" className="muted">Rayon de recherche</label>
                    <input
                        id="nearby-radius"
                        type="range"
                        min={0.1}
                        max={50}
                        step={0.1}
                        value={radiusInput}
                        disabled={!canSearch}
                        onChange={(e) => setRadiusInput(Number(e.target.value))}
                    />
                    <strong className="radius-value">{formattedRadius} km</strong>
                </div>
            </header>

            {error && (
                <ErrorState
                    message={error}
                    onRetry={() => {
                        setLoading(true)
                        setError('')
                        setReloadKey((k) => k + 1)
                    }}
                />
            )}

            {!error && loading && <LoadingState message="Vérification de votre disponibilité et position…" />}

            {!error && !loading && profile && !profile.isAvailable && (
                <section className="card">
                    <EmptyState
                        title="Vous êtes actuellement indisponible"
                        message="Activez votre disponibilité pour rechercher et prendre en charge des interventions à proximité."
                        action={
                            <button
                                type="button"
                                className="btn"
                                onClick={handleEnableAvailability}
                                disabled={togglingAvail}
                            >
                                {togglingAvail ? 'Activation…' : 'Passer en disponible'}
                            </button>
                        }
                    />
                </section>
            )}

            {!error && !loading && profile?.isAvailable && !hasPosition && (
                <section className="card">
                    <EmptyState
                        title="Position géographique requise"
                        message="Partagez votre position depuis le tableau de bord pour afficher les demandes autour de vous."
                        action={
                            <Link to="/dashboard" className="btn">
                                Définir ma position
                            </Link>
                        }
                    />
                </section>
            )}

            {!error && !loading && profile?.isAvailable && hasPosition && activeMission && (
                <section className="card">
                    <EmptyState
                        title={`Mission active en cours (${activeMission.reference})`}
                        message={`Terminez « ${activeMission.titre} » avant de rechercher ou prendre en charge une nouvelle intervention.`}
                        action={
                            <Link
                                to={`/interventions/${activeMission._id}`}
                                className="btn"
                            >
                                Ouvrir ma mission active
                            </Link>
                        }
                    />
                </section>
            )}

            {!error && !loading && canSearch && (
                <>
                    {claimError && (
                        <div className="active-mission-banner is-error" role="alert">
                            {claimError}
                        </div>
                    )}

                    <div className={`nearby-split ${searching ? 'is-refreshing' : ''}`}>
                        <NearbyMap
                            technicianLocation={profile.location}
                            locationUpdatedText={formatRelativeTime(profile.locationUpdatedAt)}
                            radiusKm={debouncedRadius}
                            interventions={visibleInterventions}
                            highlightedId={highlightedId}
                            onSelectIntervention={(id) => setHighlightedId(id)}
                        />

                        <div className="nearby-list-card">
                            {visibleInterventions.length === 0 && !searching ? (
                                <EmptyState
                                    title="Aucune demande dans ce rayon"
                                    message={`Aucune intervention ouverte dans un rayon de ${formattedRadius} km. Augmentez le rayon de recherche jusqu’à 50 km.`}
                                />
                            ) : (
                                <ul className="nearby-list">
                                    {visibleInterventions.map((inv, idx) => (
                                        <li
                                            key={inv._id}
                                            className={`nearby-item ${highlightedId === inv._id ? 'is-highlighted' : ''}`}
                                            onMouseEnter={() => setHighlightedId(inv._id)}
                                            onMouseLeave={() => setHighlightedId(null)}
                                        >
                                            <div className="nearby-item-top">
                                                <div className="nearby-item-heading">
                                                    <span className="nearby-rank">{idx + 1}</span>
                                                    <strong>{inv.titre}</strong>
                                                </div>
                                                <strong className="nearby-distance">
                                                    {formatDistanceKm(inv.distanceKm)}
                                                </strong>
                                            </div>

                                            {inv.description && (
                                                <p className="nearby-item-desc muted">{inv.description}</p>
                                            )}

                                            <div className="nearby-item-meta muted">
                                                {inv.site?.nom ?? '—'}
                                                {inv.secteur?.code ? ` · ${inv.secteur.code}` : ''}
                                                {inv.createdAt ? ` · ${formatRelativeTime(inv.createdAt)}` : ''}
                                            </div>

                                            <div className="nearby-item-actions">
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() => navigate(`/interventions/${inv._id}`)}
                                                >
                                                    Détails
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-sm"
                                                    disabled={claimingId !== null}
                                                    onClick={() => handleClaim(inv._id)}
                                                >
                                                    {claimingId === inv._id ? 'Prise en charge…' : 'Prendre en charge'}
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </>
            )}
        </>
    )
}
