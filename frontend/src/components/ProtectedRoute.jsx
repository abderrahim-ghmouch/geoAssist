import { Navigate, Outlet, useLocation } from "react-router-dom"

import { useAuth } from "../context/authContext"

// Home route for each role, used after login and when a role hits a forbidden area.
// Technician pages are not implemented yet, so only Client has a home for now.
// eslint-disable-next-line react-refresh/only-export-components
export const HOME_BY_ROLE = {
    Client: '/client/dashboard'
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
