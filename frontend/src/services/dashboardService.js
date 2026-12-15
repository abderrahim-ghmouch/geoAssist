import api from "./api"

export const getClientDashboard = async (period = '30d') => {

    const response = await api.get('/dashboard/client', { params: { period } })

    return response.data
}
