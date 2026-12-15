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
