import { useEffect, useState } from "react"

import { Link } from "react-router-dom"

import {
    getInterventions,
    createIntervention,
    getInterventionById
} from "../services/interventionService"

import { getSites } from "../services/siteService"

import { getErrorMessage } from "../services/api"

import StatusBadge from "../components/StatusBadge"

import { LoadingState, EmptyState, ErrorState } from "../components/PageState"

import {
    INTERVENTION_STATUS_FILTERS,
    formatDateTime,
    formatPersonName
} from "../utils/interventions"

import { formatCoordinates } from "../utils/geo"

const EMPTY_FORM = {
    site: '',
    titre: '',
    description: ''
}

export default function Cintervention() {

    const [interventions, setInterventions] = useState([])
    const [sites, setSites] = useState([])

    const [statusFilter, setStatusFilter] = useState('Toutes')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    // Create form state
    const [formOpen, setFormOpen] = useState(false)
    const [form, setForm] = useState(EMPTY_FORM)
    const [formError, setFormError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    // Selected intervention detail state
    const [selectedId, setSelectedId] = useState(null)
    const [detail, setDetail] = useState(null)
    const [detailLoading, setDetailLoading] = useState(false)
    const [detailError, setDetailError] = useState('')

    useEffect(() => {

        let ignore = false

        Promise.all([getInterventions(), getSites()])
            .then(([interventionsRes, sitesRes]) => {
                if (ignore) return
                setInterventions(interventionsRes.data?.interventions ?? [])
                setSites(sitesRes.data?.sites ?? [])
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                setError(getErrorMessage(err, 'Unable to load interventions.'))
            })
            .finally(() => {
                if (!ignore) setLoading(false)
            })

        return () => { ignore = true }

    }, [reloadKey])

    const retry = () => {
        setLoading(true)
        setError('')
        setReloadKey((k) => k + 1)
    }

    const openForm = () => {
        setSelectedId(null)
        setDetail(null)
        setForm({
            site: sites[0]?._id ?? '',
            titre: '',
            description: ''
        })
        setFormError('')
        setFormOpen(true)
    }

    const closeForm = () => {
        setFormOpen(false)
        setForm(EMPTY_FORM)
        setFormError('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setFormError('')

        if (!form.site) {
            setFormError('Veuillez sélectionner un site.')
            return
        }

        if (!form.titre.trim()) {
            setFormError('Le titre de l’intervention est obligatoire.')
            return
        }

        setSubmitting(true)

        try {
            const res = await createIntervention({
                site: form.site,
                titre: form.titre.trim(),
                description: form.description.trim()
            })

            const created = res.data.intervention
            setInterventions((prev) => [created, ...prev])
            setStatusFilter('Toutes')
            closeForm()
        } catch (err) {
            setFormError(getErrorMessage(err, 'Impossible de créer l’intervention.'))
        } finally {
            setSubmitting(false)
        }
    }

    const openDetail = async (id) => {
        if (selectedId === id) {
            setSelectedId(null)
            setDetail(null)
            return
        }

        setFormOpen(false)
        setSelectedId(id)
        setDetail(null)
        setDetailError('')
        setDetailLoading(true)

        try {
            const res = await getInterventionById(id)
            setDetail(res.data.intervention)
        } catch (err) {
            setDetailError(getErrorMessage(err, 'Impossible de charger les détails de l’intervention.'))
        } finally {
            setDetailLoading(false)
        }
    }

    const filteredInterventions = statusFilter === 'Toutes'
        ? interventions
        : interventions.filter((item) => item.status === statusFilter)

    return (
        <>
            <header className="page-header interventions-header">
                <div>
                    <h1>Interventions</h1>
                    <p className="muted">
                        {interventions.length} intervention{interventions.length !== 1 ? 's' : ''}
                    </p>
                </div>

                {formOpen ? (
                    <button type="button" className="btn" onClick={closeForm}>
                        Fermer
                    </button>
                ) : (
                    <button type="button" className="btn" onClick={openForm} disabled={loading}>
                        Nouvelle intervention
                    </button>
                )}
            </header>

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

            {error && <ErrorState message={error} onRetry={retry} />}

            {!error && loading && <LoadingState message="Chargement des interventions…" />}

            {!error && !loading && (
                <div className="sites-stack">
                    {formOpen && (
                        <section className="card site-form-card">
                            <h2>Nouvelle intervention</h2>

                            {sites.length === 0 ? (
                                <EmptyState
                                    title="Aucun site disponible"
                                    message="Créez d’abord un site avant de déclarer une intervention."
                                    action={
                                        <Link to="/client/sites" className="btn">
                                            Aller aux sites
                                        </Link>
                                    }
                                />
                            ) : (
                                <form className="site-form" onSubmit={handleSubmit}>
                                    <div className="site-form-row">
                                        <div className="form-group">
                                            <label htmlFor="int-titre">Titre de l’intervention</label>
                                            <input
                                                id="int-titre"
                                                type="text"
                                                placeholder="Ex. Groupe frigorifique en panne — chambre froide 2"
                                                value={form.titre}
                                                onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
                                                required
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="int-site">Site concerné</label>
                                            <select
                                                id="int-site"
                                                value={form.site}
                                                onChange={(e) => setForm((f) => ({ ...f, site: e.target.value }))}
                                                required
                                            >
                                                <option value="" disabled>Sélectionner un site</option>
                                                {sites.map((site) => (
                                                    <option key={site._id} value={site._id}>
                                                        {site.nom}
                                                        {site.secteur?.code ? ` (${site.secteur.code})` : ''}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="int-description">Description</label>
                                        <textarea
                                            id="int-description"
                                            rows={3}
                                            placeholder="Précisez les symptômes, l’urgence ou les informations d’accès…"
                                            value={form.description}
                                            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                                        />
                                    </div>

                                    <p className="muted site-form-hint">
                                        Le secteur et la position géographique sont hérités automatiquement du site sélectionné. Le statut initial est « À prendre en charge ».
                                    </p>

                                    {formError && <p className="field-error" role="alert">{formError}</p>}

                                    <div className="site-form-actions">
                                        <button type="button" className="btn btn-secondary" onClick={closeForm}>
                                            Annuler
                                        </button>
                                        <button type="submit" className="btn" disabled={submitting}>
                                            {submitting ? 'Création…' : 'Créer l’intervention'}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </section>
                    )}

                    {selectedId && (
                        <section className="card site-detail-card">
                            {detailLoading && <LoadingState message="Chargement des détails…" />}

                            {detailError && <ErrorState message={detailError} />}

                            {detail && (
                                <>
                                    <div className="site-detail-header">
                                        <div>
                                            <div className="intervention-detail-ref">
                                                <span className="ref-code">{detail.reference}</span>
                                                <StatusBadge status={detail.status} />
                                            </div>
                                            <h2>{detail.titre}</h2>
                                            {detail.description && (
                                                <p className="muted intervention-description">{detail.description}</p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => {
                                                setSelectedId(null)
                                                setDetail(null)
                                            }}
                                        >
                                            Fermer
                                        </button>
                                    </div>

                                    <div className="site-detail-meta">
                                        <div>
                                            <span className="muted">Site</span>
                                            <strong>{detail.site?.nom ?? '—'}</strong>
                                            {detail.site?.adresse && <span className="muted">{detail.site.adresse}</span>}
                                        </div>
                                        <div>
                                            <span className="muted">Secteur &amp; position</span>
                                            <strong>
                                                {detail.secteur
                                                    ? `${detail.secteur.libelle} (${detail.secteur.code})`
                                                    : '—'}
                                            </strong>
                                            <span className="muted">{formatCoordinates(detail.location)}</span>
                                        </div>
                                        <div>
                                            <span className="muted">Technicien</span>
                                            <strong>{formatPersonName(detail.technician) ?? 'Non affecté'}</strong>
                                        </div>
                                        <div>
                                            <span className="muted">Dates</span>
                                            <strong>Créée le {formatDateTime(detail.createdAt)}</strong>
                                            {detail.completedAt && (
                                                <span className="muted">Terminée le {formatDateTime(detail.completedAt)}</span>
                                            )}
                                        </div>
                                    </div>

                                    {Array.isArray(detail.history) && detail.history.length > 0 && (
                                        <div className="intervention-history">
                                            <h3>Historique</h3>
                                            <ul className="history-list">
                                                {detail.history.map((entry, idx) => (
                                                    <li key={`${entry.status}-${idx}`} className="history-item">
                                                        <StatusBadge status={entry.status} />
                                                        <span className="muted">
                                                            {formatDateTime(entry.changedAt)}
                                                            {entry.changedBy && ` · ${formatPersonName(entry.changedBy)}`}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </>
                            )}
                        </section>
                    )}

                    <section className="dashboard-card">
                        {filteredInterventions.length === 0 ? (
                            <EmptyState
                                title={
                                    interventions.length === 0
                                        ? 'Aucune intervention'
                                        : `Aucune intervention « ${statusFilter} »`
                                }
                                message={
                                    interventions.length === 0
                                        ? 'Créez votre première demande d’intervention pour l’un de vos sites.'
                                        : 'Essayez un autre filtre de statut.'
                                }
                                action={
                                    interventions.length === 0 && !formOpen ? (
                                        <button type="button" className="btn" onClick={openForm}>
                                            Nouvelle intervention
                                        </button>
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
                                            <th>Technicien</th>
                                            <th>Créée le</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredInterventions.map((intervention) => (
                                            <tr
                                                key={intervention._id}
                                                className={selectedId === intervention._id ? 'row-selected' : 'row-clickable'}
                                                onClick={() => openDetail(intervention._id)}
                                            >
                                                <td className="ref-code muted">{intervention.reference ?? '—'}</td>
                                                <td className="intervention-title-cell">
                                                    <strong>{intervention.titre}</strong>
                                                </td>
                                                <td>{intervention.site?.nom ?? '—'}</td>
                                                <td><StatusBadge status={intervention.status} /></td>
                                                <td className={intervention.technician ? '' : 'muted'}>
                                                    {formatPersonName(intervention.technician) ?? '—'}
                                                </td>
                                                <td className="muted">{formatDateTime(intervention.createdAt)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            )}
        </>
    )
}
