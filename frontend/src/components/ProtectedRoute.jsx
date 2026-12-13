import { Navigate, Outlet, useLocation } from "react-router-dom"

import { useAuth } from "../context/authContext"

// Home route for each role, used after login and when a role hits a forbidden area
// eslint-disable-next-line react-refresh/only-export-components
export const HOME_BY_ROLE = {
    Client: '/dashboard',
    Technician: '/dashboard'
}

export default function ProtectedRoute({ roles }) {

    const { isAuthenticated, user } = useAuth()

    const location = useLocation()

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location }} />
    }

    if (roles && !roles.includes(user.role)) {
        return <Navigate to={HOME_BY_ROLE[user.role] ?? '/login'} replace />
    }

    return <Outlet />
}
