import { useEffect, useState } from "react"

import { getSites, createSite, updateSite } from "../services/siteService"

import { getSecteurs } from "../services/secteurService"

import { getErrorMessage } from "../services/api"

import SiteMap from "../components/SiteMap"

import { LoadingState, EmptyState, ErrorState } from "../components/PageState"

import { fromGeoJSONPoint, toGeoJSONPoint, formatCoordinates } from "../utils/geo"

const EMPTY_FORM = {
    nom: '',
    adresse: '',
    secteur: '',
    position: null // { lat, lng }
}

export default function Csite() {

    const [sites, setSites] = useState([])
    const [secteurs, setSecteurs] = useState([])
    const [inactiveSecteursCount, setInactiveSecteursCount] = useState(0)

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    const [search, setSearch] = useState('')

    // Form state (null = closed, 'create' = new site, site object = editing)
    const [formMode, setFormMode] = useState(null)
    const [form, setForm] = useState(EMPTY_FORM)
    const [formError, setFormError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    // Selected site for details view
    const [detailSite, setDetailSite] = useState(null)

    useEffect(() => {

        let ignore = false

        Promise.all([getSites(), getSecteurs()])
            .then(([sitesRes, secteursRes]) => {
                if (ignore) return
                setSites(sitesRes.data?.sites ?? [])
                setSecteurs(secteursRes.data?.secteurs ?? [])
                setInactiveSecteursCount(secteursRes.inactiveCount ?? 0)
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                setError(getErrorMessage(err, 'Unable to load your sites.'))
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

    const openCreateForm = () => {
        setDetailSite(null)
        setFormMode('create')
        setForm({
            nom: '',
            adresse: '',
            secteur: secteurs[0]?._id ?? '',
            position: null
        })
        setFormError('')
    }

    const openEditForm = (site) => {
        setDetailSite(null)
        setFormMode(site)
        setForm({
            nom: site.nom ?? '',
            adresse: site.adresse ?? '',
            secteur: site.secteur?._id ?? site.secteur ?? '',
            position: fromGeoJSONPoint(site.location)
        })
        setFormError('')
    }

    const closeForm = () => {
        setFormMode(null)
        setForm(EMPTY_FORM)
        setFormError('')
    }

    const isEditing = Boolean(formMode && formMode !== 'create')
    const isLocked = isEditing && (formMode.interventionsCount ?? 0) > 0

    const handleSubmit = async (e) => {
        e.preventDefault()
        setFormError('')

        if (!form.nom.trim() || !form.adresse.trim()) {
            setFormError('Site name and address are required.')
            return
        }

        if (!isLocked && !form.secteur) {
            setFormError('Please select a geographic sector.')
            return
        }

        if (!isLocked && !form.position) {
            setFormError('Please click on the map to select the site location.')
            return
        }

        setSubmitting(true)

        try {
            if (isEditing) {
                const payload = {
                    nom: form.nom.trim(),
                    adresse: form.adresse.trim()
                }

                if (!isLocked) {
                    payload.secteur = form.secteur
                    payload.location = toGeoJSONPoint(form.position.lat, form.position.lng)
                }

                const res = await updateSite(formMode._id, payload)
                const updated = res.data.site

                setSites((prev) => prev.map((s) => (s._id === updated._id ? updated : s)))
                closeForm()
            } else {
                const payload = {
                    nom: form.nom.trim(),
                    adresse: form.adresse.trim(),
                    secteur: form.secteur,
                    location: toGeoJSONPoint(form.position.lat, form.position.lng)
                }

                const res = await createSite(payload)
                const created = res.data.site

                setSites((prev) => [created, ...prev])
                closeForm()
            }
        } catch (err) {
            setFormError(getErrorMessage(err, 'Unable to save site.'))
        } finally {
            setSubmitting(false)
        }
    }

    const query = search.trim().toLowerCase()
    const filteredSites = query
        ? sites.filter((site) =>
            site.nom?.toLowerCase().includes(query) ||
            site.adresse?.toLowerCase().includes(query) ||
            site.secteur?.code?.toLowerCase().includes(query) ||
            site.secteur?.libelle?.toLowerCase().includes(query)
        )
        : sites

    const totalSecteurs = secteurs.length + inactiveSecteursCount

    return (
        <>
            <header className="page-header">
                <div>
                    <h1>Sites</h1>
                    <p className="muted">
                        {sites.length} site{sites.length !== 1 ? 's' : ''}
                        {' · '}
                        {totalSecteurs} sector{totalSecteurs !== 1 ? 's' : ''}
                        {inactiveSecteursCount > 0 && ` (${inactiveSecteursCount} inactive)`}
                    </p>
                </div>

                <div className="sites-toolbar">
                    <input
                        type="search"
                        className="search-input"
                        placeholder="Search a site"
                        aria-label="Search a site"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    {formMode ? (
                        <button type="button" className="btn" onClick={closeForm}>
                            Close
                        </button>
                    ) : (
                        <button type="button" className="btn" onClick={openCreateForm} disabled={loading}>
                            Add site
                        </button>
                    )}
                </div>
            </header>

            {error && <ErrorState message={error} onRetry={retry} />}

            {!error && loading && <LoadingState message="Loading sites…" />}

            {!error && !loading && (
                <div className="sites-stack">
                    {formMode && (
                        <section className="card site-form-card">
                            <h2>{isEditing ? 'Edit site' : 'New site'}</h2>

                            <form className="site-form" onSubmit={handleSubmit}>
                                <div className="site-form-row">
                                    <div className="form-group">
                                        <label htmlFor="site-nom">Site name</label>
                                        <input
                                            id="site-nom"
                                            type="text"
                                            placeholder="e.g. Entrepôt Nord"
                                            value={form.nom}
                                            onChange={(e) => setForm((f) => ({ ...f, nom: e.target.value }))}
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="site-secteur">Geographic sector</label>
                                        <select
                                            id="site-secteur"
                                            value={form.secteur}
                                            disabled={isLocked}
                                            onChange={(e) => setForm((f) => ({ ...f, secteur: e.target.value }))}
                                            required
                                        >
                                            <option value="" disabled>Select a sector</option>
                                            {secteurs.map((sec) => (
                                                <option key={sec._id} value={sec._id}>
                                                    {sec.libelle} ({sec.code})
                                                </option>
                                            ))}
                                            {isEditing && formMode.secteur && !secteurs.some((s) => s._id === formMode.secteur._id) && (
                                                <option value={formMode.secteur._id}>
                                                    {formMode.secteur.libelle} ({formMode.secteur.code}) — inactive
                                                </option>
                                            )}
                                        </select>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="site-adresse">Address</label>
                                    <input
                                        id="site-adresse"
                                        type="text"
                                        placeholder="Number, street, district"
                                        value={form.adresse}
                                        onChange={(e) => setForm((f) => ({ ...f, adresse: e.target.value }))}
                                        required
                                    />
                                </div>

                                <SiteMap
                                    selectedPosition={form.position}
                                    onSelect={(position) => setForm((f) => ({ ...f, position }))}
                                    sites={sites}
                                    excludeSiteId={isEditing ? formMode._id : null}
                                    disabled={isLocked}
                                    showGeolocate={!isLocked}
                                    height={290}
                                />

                                <p className="muted site-form-hint">
                                    {isLocked
                                        ? 'This site already has interventions: its location and sector are locked and can no longer be changed.'
                                        : 'Click on the map to place the marker. Only active sectors are listed; location and sector become immutable after the first intervention.'}
                                </p>

                                {formError && <p className="field-error" role="alert">{formError}</p>}

                                <div className="site-form-actions">
                                    <button type="button" className="btn btn-secondary" onClick={closeForm}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn" disabled={submitting}>
                                        {submitting
                                            ? 'Saving…'
                                            : isEditing ? 'Save changes' : 'Create site'}
                                    </button>
                                </div>
                            </form>
                        </section>
                    )}

                    {detailSite && (
                        <section className="card site-detail-card">
                            <div className="site-detail-header">
                                <div>
                                    <h2>{detailSite.nom}</h2>
                                    <p className="muted">{detailSite.adresse}</p>
                                </div>
                                <div className="site-detail-actions">
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => openEditForm(detailSite)}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => setDetailSite(null)}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>

                            <div className="site-detail-meta">
                                <div>
                                    <span className="muted">Sector</span>
                                    <strong>
                                        {detailSite.secteur
                                            ? `${detailSite.secteur.libelle} (${detailSite.secteur.code})`
                                            : '—'}
                                    </strong>
                                </div>
                                <div>
                                    <span className="muted">Coordinates</span>
                                    <strong>{formatCoordinates(detailSite.location)}</strong>
                                </div>
                                <div>
                                    <span className="muted">Interventions</span>
                                    <strong>{detailSite.interventionsCount ?? 0}</strong>
                                </div>
                                <div>
                                    <span className="muted">Location &amp; sector</span>
                                    <strong>
                                        {(detailSite.interventionsCount ?? 0) > 0 ? 'Locked' : 'Editable'}
                                    </strong>
                                </div>
                            </div>

                            <SiteMap
                                selectedPosition={fromGeoJSONPoint(detailSite.location)}
                                sites={sites}
                                excludeSiteId={detailSite._id}
                                disabled={true}
                                zoom={15}
                                height={240}
                            />
                        </section>
                    )}

                    <section className="dashboard-card">
                        {filteredSites.length === 0 ? (
                            <EmptyState
                                title={sites.length === 0 ? 'No sites yet' : 'No matching sites'}
                                message={
                                    sites.length === 0
                                        ? 'Add your first site to start requesting interventions.'
                                        : 'Try a different search term.'
                                }
                                action={
                                    sites.length === 0 && !formMode ? (
                                        <button type="button" className="btn" onClick={openCreateForm}>
                                            Add site
                                        </button>
                                    ) : null
                                }
                            />
                        ) : (
                            <div className="table-wrapper">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Site</th>
                                            <th>Address</th>
                                            <th>Sector</th>
                                            <th>Coordinates</th>
                                            <th>Interventions</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredSites.map((site) => (
                                            <tr
                                                key={site._id}
                                                className={detailSite?._id === site._id ? 'row-selected' : 'row-clickable'}
                                                onClick={() => setDetailSite(site)}
                                            >
                                                <td><strong>{site.nom}</strong></td>
                                                <td>{site.adresse}</td>
                                                <td>{site.secteur?.code ?? '—'}</td>
                                                <td className="muted">{formatCoordinates(site.location)}</td>
                                                <td><strong>{site.interventionsCount ?? 0}</strong></td>
                                                <td className="table-actions" onClick={(e) => e.stopPropagation()}>
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary btn-sm"
                                                        onClick={() => openEditForm(site)}
                                                    >
                                                        Edit
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {!formMode && !detailSite && sites.length > 0 && (
                        <section className="dashboard-card">
                            <div className="section-heading">
                                <h2>Sites map</h2>
                                <span className="muted">
                                    {filteredSites.length} location{filteredSites.length !== 1 ? 's' : ''}
                                </span>
                            </div>
                            <div className="sites-overview-map">
                                <SiteMap sites={filteredSites} zoom={13} height={300} />
                            </div>
                        </section>
                    )}
                </div>
            )}
        </>
    )
}
