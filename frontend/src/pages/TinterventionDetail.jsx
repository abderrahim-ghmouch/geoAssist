import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"

import { useAuth } from "../context/authContext"
import {
    getInterventionById,
    claimIntervention,
    updateInterventionStatus,
    addInterventionNote
} from "../services/interventionService"
import { getErrorMessage } from "../services/api"

import SiteMap from "../components/SiteMap"
import StatusBadge from "../components/StatusBadge"
import { LoadingState, ErrorState } from "../components/PageState"

import { fromGeoJSONPoint, formatCoordinates } from "../utils/geo"
import {
    buildJournalEntries,
    formatDateTime,
    formatTimeOnly,
    formatPersonName,
    formatPersonInitials,
    formatDistanceKm
} from "../utils/interventions"

const STEP_FLOW = [
    { key: 'À prendre en charge', label: 'Créée' },
    { key: 'Affectée', label: 'Affectée' },
    { key: 'En cours', label: 'En cours' },
    { key: 'Terminée', label: 'Terminée' }
]

export default function TinterventionDetail() {

    const { id } = useParams()
    const { user } = useAuth()

    const [intervention, setIntervention] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    const [actionLoading, setActionLoading] = useState(false)
    const [actionError, setActionError] = useState('')

    const [noteText, setNoteText] = useState('')
    const [noteSubmitting, setNoteSubmitting] = useState(false)
    const [noteError, setNoteError] = useState('')

    useEffect(() => {
        let ignore = false

        getInterventionById(id)
            .then((res) => {
                if (ignore) return
                setIntervention(res.data.intervention)
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                setError(getErrorMessage(err, 'Impossible de charger les détails de cette intervention.'))
            })
            .finally(() => {
                if (!ignore) setLoading(false)
            })

        return () => { ignore = true }
    }, [id, reloadKey])

    const handleClaim = async () => {
        setActionError('')
        setActionLoading(true)
        try {
            const res = await claimIntervention(id)
            setIntervention(res.data.intervention)
        } catch (err) {
            setActionError(getErrorMessage(err, 'Impossible de prendre en charge cette intervention.'))
        } finally {
            setActionLoading(false)
        }
    }

    const handleStatusChange = async (nextStatus) => {
        setActionError('')
        setActionLoading(true)
        try {
            const res = await updateInterventionStatus(id, nextStatus)
            setIntervention(res.data.intervention)
        } catch (err) {
            setActionError(getErrorMessage(err, 'Impossible de mettre à jour le statut.'))
        } finally {
            setActionLoading(false)
        }
    }

    const handleAddNote = async (e) => {
        e.preventDefault()
        setNoteError('')

        if (!noteText.trim()) {
            setNoteError('Veuillez saisir une note avant de valider.')
            return
        }

        setNoteSubmitting(true)
        try {
            const res = await addInterventionNote(id, noteText.trim())
            setIntervention(res.data.intervention)
            setNoteText('')
        } catch (err) {
            setNoteError(getErrorMessage(err, 'Impossible d’ajouter la note.'))
        } finally {
            setNoteSubmitting(false)
        }
    }

    if (error) {
        return (
            <ErrorState
                message={error}
                onRetry={() => {
                    setLoading(true)
                    setError('')
                    setReloadKey((k) => k + 1)
                }}
            />
        )
    }

    if (loading || !intervention) {
        return <LoadingState message="Chargement de l’intervention…" />
    }

    const myId = user?.id ?? user?._id
    const assignedTechId = intervention.technician?._id ?? intervention.technician
    const isAssignedToMe = Boolean(myId && assignedTechId && String(assignedTechId) === String(myId))
    const isOpen = intervention.status === 'À prendre en charge' && !assignedTechId
    const isCompleted = intervention.status === 'Terminée'

    const currentStepIdx = STEP_FLOW.findIndex((s) => s.key === intervention.status)
    const stepTimeMap = new Map()
    stepTimeMap.set('À prendre en charge', intervention.createdAt)
    for (const h of intervention.history ?? []) {
        if (!stepTimeMap.has(h.status)) {
            stepTimeMap.set(h.status, h.changedAt)
        }
    }
    if (intervention.completedAt) {
        stepTimeMap.set('Terminée', intervention.completedAt)
    }

    const journalEntries = buildJournalEntries(intervention)
    const sitePoint = fromGeoJSONPoint(intervention.location ?? intervention.site?.location)
    const backTo = isOpen ? '/nearby' : '/interventions'
    const backLabel = isOpen ? '← Retour aux interventions à proximité' : '← Retour aux interventions'

    return (
        <>
            <header className="tech-detail-header">
                <div className="tech-detail-heading">
                    <h1>{intervention.titre}</h1>
                    <Link to={backTo} className="tech-back-link">
                        {backLabel}
                    </Link>
                    <p className="muted">
                        {intervention.reference} · créée le {formatDateTime(intervention.createdAt)}
                    </p>
                </div>

                <div className="tech-detail-actions">
                    <StatusBadge status={intervention.status} />

                    {isOpen && (
                        <button
                            type="button"
                            className="btn"
                            disabled={actionLoading}
                            onClick={handleClaim}
                        >
                            {actionLoading ? 'Prise en charge…' : 'Prendre en charge'}
                        </button>
                    )}

                    {isAssignedToMe && (
                        <>
                            <button
                                type="button"
                                className={intervention.status === 'Affectée' ? 'btn' : 'btn btn-secondary'}
                                disabled={actionLoading || intervention.status !== 'Affectée'}
                                onClick={() => handleStatusChange('En cours')}
                            >
                                Démarrer
                            </button>

                            <button
                                type="button"
                                className={intervention.status === 'En cours' ? 'btn' : 'btn btn-secondary'}
                                disabled={actionLoading || intervention.status !== 'En cours'}
                                onClick={() => handleStatusChange('Terminée')}
                            >
                                Terminer l’intervention
                            </button>
                        </>
                    )}
                </div>
            </header>

            {actionError && (
                <div className="active-mission-banner is-error" role="alert">
                    {actionError}
                </div>
            )}

            <div className="tech-detail-grid">
                {/* Left column: Description + Stepper, and Journal */}
                <div className="sites-stack">
                    <section className="card">
                        <h2 className="detail-card-title">Description</h2>
                        <p className="detail-description-text">
                            {intervention.description || 'Aucune description complémentaire fournie.'}
                        </p>

                        <div className="status-stepper" aria-label="Progression de l’intervention">
                            {STEP_FLOW.map((step, idx) => {
                                const reached = idx <= currentStepIdx
                                const stepTime = reached ? stepTimeMap.get(step.key) : null

                                return (
                                    <div
                                        key={step.key}
                                        className={`stepper-node ${reached ? 'is-reached' : ''}`}
                                    >
                                        <div className="stepper-track">
                                            <span className="stepper-dot" />
                                            {idx < STEP_FLOW.length - 1 && (
                                                <span
                                                    className={`stepper-line ${idx < currentStepIdx ? 'is-filled' : ''}`}
                                                />
                                            )}
                                        </div>
                                        <strong>{step.label}</strong>
                                        <span className="muted">
                                            {stepTime ? formatTimeOnly(stepTime) : '—'}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </section>

                    <section className="card">
                        <h2 className="detail-card-title">Journal</h2>

                        <ul className="journal-timeline">
                            {journalEntries.map((entry) => (
                                <li key={entry.id} className="journal-entry">
                                    <span className="journal-time muted">
                                        {formatTimeOnly(entry.at)}
                                    </span>

                                    <div className="journal-body">
                                        <div className="journal-author">
                                            <strong>
                                                {formatPersonName(entry.author) ?? 'Système'}
                                            </strong>
                                            <span className="muted">
                                                {' · '}
                                                {entry.kind === 'note' ? 'note' : 'changement de statut'}
                                            </span>
                                        </div>

                                        {entry.kind === 'note' ? (
                                            <div className="journal-note-bubble">
                                                {entry.text}
                                            </div>
                                        ) : (
                                            <p className="muted journal-status-text">{entry.text}</p>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>

                        {isAssignedToMe && !isCompleted && (
                            <form className="journal-note-form" onSubmit={handleAddNote}>
                                <label htmlFor="journal-note-input">Ajouter une note</label>
                                <textarea
                                    id="journal-note-input"
                                    rows={3}
                                    placeholder="Précisions, accès, avancement…"
                                    value={noteText}
                                    onChange={(e) => setNoteText(e.target.value)}
                                />
                                {noteError && <p className="field-error" role="alert">{noteError}</p>}
                                <div>
                                    <button type="submit" className="btn" disabled={noteSubmitting}>
                                        {noteSubmitting ? 'Ajout…' : 'Ajouter la note'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {isCompleted && (
                            <p className="muted journal-readonly-hint">
                                Intervention terminée : le journal est en lecture seule.
                            </p>
                        )}
                    </section>
                </div>

                {/* Right column: Site card + Demandeur card */}
                <div className="sites-stack">
                    <section className="card tech-side-card">
                        <h2 className="detail-card-title">Site</h2>

                        <div className="tech-site-summary">
                            <strong>{intervention.site?.nom ?? '—'}</strong>
                            <span className="muted">{intervention.site?.adresse ?? '—'}</span>
                        </div>

                        {sitePoint && (
                            <SiteMap
                                selectedPosition={sitePoint}
                                disabled={true}
                                zoom={15}
                                height={200}
                            />
                        )}

                        <p className="muted tech-site-footer">
                            {intervention.secteur?.code ? `Secteur ${intervention.secteur.code} · ` : ''}
                            {formatCoordinates(intervention.location ?? intervention.site?.location)}
                            {intervention.distanceKm != null && ` · ${formatDistanceKm(intervention.distanceKm)}`}
                        </p>
                    </section>

                    <section className="card tech-side-card">
                        <h2 className="detail-card-title">Demandeur</h2>

                        <div className="user tech-requester">
                            <div className="avatar">
                                {formatPersonInitials(intervention.client)}
                            </div>
                            <div>
                                <b>{formatPersonName(intervention.client) ?? 'Client'}</b>
                                {intervention.client?.email && (
                                    <div className="muted">{intervention.client.email}</div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </>
    )
}
