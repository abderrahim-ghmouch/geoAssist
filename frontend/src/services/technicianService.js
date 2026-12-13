import api from "./api"

export const getMyTechnicianProfile = async () => {
    const response = await api.get("/techniciens/me")
    return response.data
}

export const getTechnicianDashboard = async () => {
    const response = await api.get("/techniciens/me/dashboard")
    return response.data
}

export const updateTechnicianPosition = async (location) => {
    const response = await api.patch("/techniciens/me/position", { location })
    return response.data
}

export const updateTechnicianAvailability = async (isAvailable) => {
    const response = await api.patch("/techniciens/me/disponibilite", { isAvailable })
    return response.data
}
