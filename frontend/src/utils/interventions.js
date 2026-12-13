// Dashboard distribution keys matching App.css modifiers
export const INTERVENTION_STATUSES = ['available', 'assigned', 'inProgress', 'completed']

// Canonical French status values stored in the backend Intervention model
export const INTERVENTION_STATUS_FILTERS = [
    'Toutes',
    'À prendre en charge',
    'Affectée',
    'En cours',
    'Terminée'
]

export const STATUS_CSS_KEY = {
    'À prendre en charge': 'available',
    'Affectée': 'assigned',
    'En cours': 'inProgress',
    'Terminée': 'completed',
    available: 'available',
    assigned: 'assigned',
    inProgress: 'inProgress',
    completed: 'completed'
}

export const STATUS_LABELS = {
    available: 'À prendre en charge',
    assigned: 'Affectée',
    inProgress: 'En cours',
    completed: 'Terminée',
    'À prendre en charge': 'À prendre en charge',
    'Affectée': 'Affectée',
    'En cours': 'En cours',
    'Terminée': 'Terminée'
}

export const formatDate = (value) => {

    if (!value) return '—'

    return new Date(value).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    })
}

export const formatDateTime = (value) => {

    if (!value) return '—'

    return new Date(value).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    })
}

export const formatTimeOnly = (value) => {

    if (!value) return '—'

    return new Date(value).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
    })
}

export const formatRelativeTime = (value) => {

    if (!value) return ''

    const diffMs = Date.now() - new Date(value).getTime()
    const minutes = Math.max(1, Math.floor(diffMs / 60000))

    if (minutes < 60) return `il y a ${minutes} min`

    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `il y a ${hours} h`

    const days = Math.floor(hours / 24)
    return `il y a ${days} j`
}

export const formatDistanceKm = (distanceKm) => {

    if (distanceKm == null || !Number.isFinite(Number(distanceKm))) return '—'

    return `${Number(distanceKm).toFixed(1).replace('.', ',')} km`
}

export const formatPersonName = (person) => {

    if (!person) return null

    return `${person.firstName ?? ''} ${person.lastName ?? ''}`.trim()
}

export const formatPersonInitials = (person) => {

    if (!person) return '?'

    return `${person.firstName?.[0] ?? ''}${person.lastName?.[0] ?? ''}`.toUpperCase() || '?'
}

const DEFAULT_STATUS_TEXT = {
    'À prendre en charge': 'Intervention créée.',
    'Affectée': 'Prise en charge — statut Affectée.',
    'En cours': 'Intervention démarrée — statut En cours.',
    'Terminée': 'Intervention terminée — statut Terminée.'
}

// Combines status history and notes into a single chronological activity journal
export const buildJournalEntries = (intervention) => {

    if (!intervention) return []

    const entries = []

    for (const h of intervention.history ?? []) {
        entries.push({
            id: `status-${h.status}-${h.changedAt}`,
            kind: 'status',
            status: h.status,
            author: h.changedBy ?? null,
            text: h.note || DEFAULT_STATUS_TEXT[h.status] || `Statut : ${h.status}`,
            at: h.changedAt
        })
    }

    for (const n of intervention.notes ?? []) {
        entries.push({
            id: `note-${n._id ?? n.createdAt}`,
            kind: 'note',
            author: n.author ?? null,
            text: n.content,
            at: n.createdAt
        })
    }

    entries.sort((a, b) => new Date(a.at) - new Date(b.at))

    return entries
}
