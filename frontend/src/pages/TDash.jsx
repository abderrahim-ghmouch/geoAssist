import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import {
    getTechnicianDashboard,
    updateTechnicianAvailability,
    updateTechnicianPosition
} from "../services/technicianService"

import { getErrorMessage } from "../services/api"

import SiteMap from "../components/SiteMap"
import { LoadingState, EmptyState, ErrorState } from "../components/PageState"

import { fromGeoJSONPoint, toGeoJSONPoint, formatCoordinates } from "../utils/geo"
import {
    formatPersonName,
    formatTimeOnly,
    formatRelativeTime
} from "../utils/interventions"

export default function TDash() {

    const navigate = useNavigate()

    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    const [pickingOnMap, setPickingOnMap] = useState(false)
    const [savingPosition, setSavingPosition] = useState(false)
    const [savingAvail, setSavingAvail] = useState(false)
    const [actionError, setActionError] = useState('')

    useEffect(() => {
        let ignore = false

        getTechnicianDashboard()
            .then((res) => {
                if (ignore) return
                setData(res.data)
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                setError(getErrorMessage(err, 'Impossible de charger le tableau de bord technicien.'))
            })
            .finally(() => {
                if (!ignore) setLoading(false)
            })

        return () => { ignore = true }
    }, [reloadKey])

    const refresh = () => {
        setReloadKey((k) => k + 1)
    }

    const retry = () => {
        setLoading(true)
        setError('')
        refresh()
    }

    const saveCoordinates = async (lat, lng) => {
        setActionError('')
        setSavingPosition(true)

        try {
            const point = toGeoJSONPoint(lat, lng)
            await updateTechnicianPosition(point)
            setPickingOnMap(false)
            refresh()
        } catch (err) {
            setActionError(getErrorMessage(err, 'Impossible de mettre à jour votre position.'))
        } finally {
            setSavingPosition(false)
        }
    }

    const handleGeolocate = () => {
        if (!navigator.geolocation) {
            setActionError('La géolocalisation n’est pas prise en charge par votre navigateur.')
            return
        }

        setActionError('')
        setSavingPosition(true)

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                saveCoordinates(pos.coords.latitude, pos.coords.longitude)
            },
            () => {
                setSavingPosition(false)
                setActionError('Impossible de récupérer votre position actuelle. Utilisez « Choisir sur la carte ».')
            },
            { enableHighAccuracy: true, timeout: 8000 }
        )
    }

    const handleToggleAvailability = async () => {
        if (!data?.technician || savingAvail) return
        setActionError('')
        setSavingAvail(true)

        const next = !data.technician.isAvailable

        try {
            const res = await updateTechnicianAvailability(next)
            setData((prev) => ({
                ...prev,
                technician: res.data.technician
            }))
        } catch (err) {
            setActionError(getErrorMessage(err, 'Impossible de modifier votre disponibilité.'))
        } finally {
            setSavingAvail(false)
        }
    }

    const technician = data?.technician
    const activeMission = data?.activeMission
    const counts = data?.counts
    const recentActivity = data?.recentActivity ?? []
    const currentPos = fromGeoJSONPoint(technician?.location)

    return (
        <>
            <header className="page-header">
                <div>
                    <h1>Tableau de bord</h1>
                    <p className="muted">Votre disponibilité, votre position et vos missions</p>
                </div>

                {technician && (
                    <button
                        type="button"
                        className={`availability-toggle ${technician.isAvailable ? 'is-online' : 'is-offline'}`}
                        onClick={handleToggleAvailability}
                        disabled={savingAvail}
                        aria-pressed={technician.isAvailable}
                    >
                        <span className="availability-dot" />
                        <span>{technician.isAvailable ? 'Disponible' : 'Indisponible'}</span>
                        <span className="availability-action">
                            {savingAvail ? '…' : technician.isAvailable ? 'Passer hors ligne' : 'Activer'}
                        </span>
                    </button>
                )}
            </header>

            {error && <ErrorState message={error} onRetry={retry} />}

            {!error && loading && <LoadingState message="Chargement du tableau de bord…" />}

            {!error && !loading && data && (
                <div className="sites-stack">
                    {/* Position Card */}
                    <section className="card tech-position-card">
                        <div className="tech-position-header">
                            <div>
                                <span className="muted">Ma position</span>
                                <h2 className="tech-coords-heading">
                                    {currentPos
                                        ? formatCoordinates(technician.location)
                                        : 'Position non partagée'}
                                </h2>
                            </div>
                            {technician?.locationUpdatedAt && (
                                <span className="muted">
                                    Mise à jour {formatRelativeTime(technician.locationUpdatedAt)}
                                </span>
                            )}
                        </div>

                        <div className="tech-position-map-wrap">
                            <SiteMap
                                selectedPosition={currentPos}
                                onSelect={
                                    pickingOnMap
                                        ? (pos) => saveCoordinates(pos.lat, pos.lng)
                                        : null
                                }
                                disabled={!pickingOnMap || savingPosition}
                                height={230}
                                zoom={13}
                            />
                        </div>

                        {pickingOnMap && (
                            <p className="muted">
                                Cliquez sur la carte pour enregistrer votre position actuelle.
                            </p>
                        )}

                        {actionError && <p className="field-error" role="alert">{actionError}</p>}

                        <div className="site-form-actions">
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={handleGeolocate}
                                disabled={savingPosition}
                            >
                                {savingPosition ? 'Mise à jour…' : 'Utiliser ma position'}
                            </button>

                            <button
                                type="button"
                                className={`btn btn-sm ${pickingOnMap ? '' : 'btn-secondary'}`}
                                onClick={() => setPickingOnMap((v) => !v)}
                                disabled={savingPosition}
                            >
                                {pickingOnMap ? 'Annuler la sélection' : 'Choisir sur la carte'}
                            </button>
                        </div>
                    </section>

                    {/* 3 KPI Cards */}
                    <section className="tech-kpi-grid">
                        <div className="card tech-kpi-card">
                            <span className="stat-label">Missions affectées</span>
                            <strong className="tech-kpi-number">{counts.activeMissions}</strong>
                            {activeMission ? (
                                <Link
                                    to={`/interventions/${activeMission._id}`}
                                    className="tech-kpi-link"
                                >
                                    {activeMission.reference} · {activeMission.status.toLowerCase()} →
                                </Link>
                            ) : (
                                <span className="stat-description">Aucune mission active</span>
                            )}
                        </div>

                        <div className="card tech-kpi-card">
                            <span className="stat-label">Interventions terminées</span>
                            <strong className="tech-kpi-number">{counts.completedInterventions}</strong>
                            <span className="stat-description">depuis votre arrivée</span>
                        </div>

                        <div className="card tech-kpi-card tech-quick-card">
                            <span className="stat-label">Accès rapide</span>
                            <strong className="tech-quick-title">
                                {currentPos
                                    ? `${counts.nearbyWithin5km} demande${counts.nearbyWithin5km !== 1 ? 's' : ''} à moins de 5 km`
                                    : 'Partagez votre position'}
                            </strong>
                            <button
                                type="button"
                                className="btn tech-quick-btn"
                                onClick={() => navigate('/nearby')}
                            >
                                Voir à proximité
                            </button>
                        </div>
                    </section>

                    {/* Recent Activity */}
                    <section className="dashboard-card">
                        <h2>Activité récente</h2>

                        {recentActivity.length === 0 ? (
                            <EmptyState message="Aucune activité récente sur vos interventions." />
                        ) : (
                            <ul className="tech-activity-list">
                                {recentActivity.map((item, idx) => (
                                    <li
                                        key={`${item.interventionId}-${item.at}-${idx}`}
                                        className="tech-activity-item"
                                        onClick={() => navigate(`/interventions/${item.interventionId}`)}
                                    >
                                        <span className="tech-activity-time muted">
                                            {formatTimeOnly(item.at)}
                                        </span>
                                        <div className="tech-activity-body">
                                            <div className="tech-activity-title">
                                                <strong>{item.reference}</strong>
                                                {item.author && (
                                                    <span className="muted">
                                                        {' · '}
                                                        {formatPersonName(item.author)}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="muted">{item.text}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            )}
        </>
    )
}
