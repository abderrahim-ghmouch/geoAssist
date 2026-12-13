import api from "./api"

export const getSites = async () => {

    const response = await api.get("/sites")

    return response.data
}

export const getSiteById = async (siteId) => {

    const response = await api.get(`/sites/${siteId}`)

    return response.data
}

export const createSite = async (siteData) => {

    const response = await api.post("/sites", siteData)

    return response.data
}

export const updateSite = async (siteId, siteData) => {

    const response = await api.patch(`/sites/${siteId}`, siteData)

    return response.data
}
