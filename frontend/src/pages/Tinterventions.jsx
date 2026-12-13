import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import { getInterventions } from "../services/interventionService"
import { getErrorMessage } from "../services/api"

import StatusBadge from "../components/StatusBadge"
import { LoadingState, EmptyState, ErrorState } from "../components/PageState"

import {
    INTERVENTION_STATUS_FILTERS,
    formatDateTime,
    formatDistanceKm
} from "../utils/interventions"

const ACTIVE_STATUSES = ['Affectée', 'En cours']

export default function Tinterventions() {

    const navigate = useNavigate()

    const [interventions, setInterventions] = useState([])
    const [statusFilter, setStatusFilter] = useState('Toutes')

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        let ignore = false

        getInterventions()
            .then((res) => {
                if (ignore) return
                setInterventions(res.data?.interventions ?? [])
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                setError(getErrorMessage(err, 'Impossible de charger vos interventions.'))
            })
            .finally(() => {
                if (!ignore) setLoading(false)
            })

        return () => { ignore = true }
    }, [reloadKey])

    const activeMission = interventions.find((inv) => ACTIVE_STATUSES.includes(inv.status))

    const filtered = statusFilter === 'Toutes'
        ? interventions
        : interventions.filter((inv) => inv.status === statusFilter)

    return (
        <>
            <header className="page-header interventions-header">
                <div>
                    <h1>Mes interventions</h1>
                    <p className="muted">Interventions qui vous sont affectées</p>
                </div>

                {!activeMission && (
                    <Link to="/nearby" className="btn">
                        Voir à proximité
                    </Link>
                )}
            </header>

            {!loading && activeMission && (
                <div
                    className="active-mission-banner row-clickable"
                    onClick={() => navigate(`/interventions/${activeMission._id}`)}
                >
                    <strong>Mission active</strong>
                    <span className="muted">
                        {' · '}
                        {activeMission.reference} — {activeMission.titre}.{' '}
                    </span>
                    <span>Terminez-la avant d’en démarrer une autre.</span>
                </div>
            )}

            <div className="filter-pills" role="group" aria-label="Filtrer par statut">
                {INTERVENTION_STATUS_FILTERS.map((status) => (
                    <button
                        key={status}
                        type="button"
                        className={`filter-pill ${statusFilter === status ? 'active' : ''}`}
                        aria-pressed={statusFilter === status}
                        onClick={() => setStatusFilter(status)}
                    >
                        {status}
                    </button>
                ))}
            </div>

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

            {!error && loading && <LoadingState message="Chargement de vos missions…" />}

            {!error && !loading && (
                <section className="dashboard-card">
                    {filtered.length === 0 ? (
                        <EmptyState
                            title={
                                interventions.length === 0
                                    ? 'Aucune intervention affectée'
                                    : `Aucune intervention « ${statusFilter} »`
                            }
                            message={
                                interventions.length === 0
                                    ? 'Consultez les interventions à proximité pour prendre en charge votre première mission.'
                                    : 'Essayez un autre filtre de statut.'
                            }
                            action={
                                interventions.length === 0 ? (
                                    <Link to="/nearby" className="btn">
                                        Rechercher à proximité
                                    </Link>
                                ) : null
                            }
                        />
                    ) : (
                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Réf.</th>
                                        <th>Intervention</th>
                                        <th>Site</th>
                                        <th>Statut</th>
                                        <th>Prise en charge</th>
                                        <th>Distance</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((inv) => (
                                        <tr
                                            key={inv._id}
                                            className="row-clickable"
                                            onClick={() => navigate(`/interventions/${inv._id}`)}
                                        >
                                            <td className="ref-code muted">{inv.reference}</td>
                                            <td className="intervention-title-cell">
                                                <strong>{inv.titre}</strong>
                                            </td>
                                            <td>
                                                {inv.site?.nom ?? '—'}
                                                {inv.secteur?.code ? ` · ${inv.secteur.code}` : ''}
                                            </td>
                                            <td><StatusBadge status={inv.status} /></td>
                                            <td className="muted">
                                                {formatDateTime(inv.claimedAt || inv.createdAt)}
                                            </td>
                                            <td className={inv.distanceKm != null ? '' : 'muted'}>
                                                {inv.distanceKm != null ? (
                                                    <strong>{formatDistanceKm(inv.distanceKm)}</strong>
                                                ) : '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </>
    )
}
