import axios from "axios"

export const TOKEN_KEY = 'token'

const api = axios.create({

    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',

    timeout: 10000,

    headers: {
        'Content-Type': 'application/json'
    }
});

// Attach the JWT to every request
api.interceptors.request.use((config) => {

    const token = localStorage.getItem(TOKEN_KEY)

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    return config
})

// Lets the auth layer react to an expired / invalid session without coupling this file to React
let unauthorizedHandler = null

export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler
}

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isLoginRequest = error.config?.url?.endsWith('/login')

        if (error.response?.status === 401 && !isLoginRequest && unauthorizedHandler) {
            unauthorizedHandler()
        }

        return Promise.reject(error)
    }
)

// Extracts a readable message from an API error
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {

    if (error.response?.data?.message) return error.response.data.message

    if (error.code === 'ECONNABORTED') return 'The server took too long to respond.'

    if (!error.response) return 'Unable to reach the server. Check your connection.'

    return fallback
}

export default api
