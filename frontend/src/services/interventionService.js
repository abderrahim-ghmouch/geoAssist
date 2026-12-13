import api from "./api"

export const getInterventions = async (status) => {

    const params = status && status !== 'Toutes' ? { status } : undefined

    const response = await api.get("/interventions", { params })

    return response.data
}

export const createIntervention = async (interventionData) => {

    const response = await api.post("/interventions", interventionData)

    return response.data
}

export const getInterventionById = async (id) => {

    const response = await api.get(`/interventions/${id}`)

    return response.data
}

export const getNearbyInterventions = async (radiusKm = 5) => {

    const response = await api.get("/interventions/proches", {
        params: { rayon: radiusKm }
    })

    return response.data
}

export const claimIntervention = async (id) => {

    const response = await api.patch(`/interventions/${id}/prise-en-charge`)

    return response.data
}

export const updateInterventionStatus = async (id, status) => {

    const response = await api.patch(`/interventions/${id}/statut`, { status })

    return response.data
}

export const addInterventionNote = async (id, content) => {

    const response = await api.post(`/interventions/${id}/notes`, { content })

    return response.data
}
