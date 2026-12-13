import { useState, useEffect, useCallback, createContext, useContext } from "react"

import { Login as Request } from '../services/authService'

import { TOKEN_KEY, setUnauthorizedHandler } from '../services/api'

const USER_KEY = 'user'

const AuthContext = createContext(null)

const readStoredUser = function () {

    try {
        const stored = localStorage.getItem(USER_KEY)
        return stored ? JSON.parse(stored) : null
    } catch {
        return null
    }
}

export const AuthProvider = function ({ children }) {

    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))

    // Persisted so the session (and the sidebar) survive a page refresh
    const [user, setUser] = useState(() => (localStorage.getItem(TOKEN_KEY) ? readStoredUser() : null))

    const login = async function (email, password) {

        const response = await Request({ email, password })

        const { token: newToken, user: loggedUser } = response.data

        localStorage.setItem(TOKEN_KEY, newToken)
        localStorage.setItem(USER_KEY, JSON.stringify(loggedUser))

        setToken(newToken)
        setUser(loggedUser)

        return loggedUser
    }

    const logout = useCallback(function () {

        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)

        setToken(null)
        setUser(null)
    }, [])

    // Expired or invalid token -> drop the session, ProtectedRoute redirects to /login
    useEffect(() => {
        setUnauthorizedHandler(logout)
        return () => setUnauthorizedHandler(null)
    }, [logout])

    const value = {
        user,
        token,
        login,
        logout,
        isAuthenticated: Boolean(token && user)
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = function () {

    return useContext(AuthContext)
}
