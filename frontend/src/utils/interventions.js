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

export const formatPersonName = (person) => {

    if (!person) return null

    return `${person.firstName ?? ''} ${person.lastName ?? ''}`.trim()
}
