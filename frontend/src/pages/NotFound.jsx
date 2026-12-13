import { Link, useLocation, useNavigate } from "react-router-dom"

import { useAuth } from "../context/authContext"
import { HOME_BY_ROLE } from "../components/ProtectedRoute"

export default function NotFound() {

    const { isAuthenticated, user } = useAuth()
    const location = useLocation()
    const navigate = useNavigate()

    const homePath = isAuthenticated && user ? (HOME_BY_ROLE[user.role] ?? '/login') : '/login'
    const homeLabel = isAuthenticated ? 'Back to dashboard' : 'Go to sign in'

    return (
        <main className="not-found-page">
            <section className="not-found-card">
                <header className="login-header not-found-brand">
                    <div className="login-logo">G</div>
                    <span className="login-brand">GEOASSIST</span>
                </header>

                <span className="login-subtitle">ERROR · PAGE NOT FOUND</span>
                <div className="not-found-code" aria-hidden="true">404</div>
                <h1>This page does not exist</h1>
                <p className="muted not-found-desc">
                    No route matched <code className="not-found-path">{location.pathname}</code>.
                    Check the address or return to your workspace.
                </p>

                <div className="not-found-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate(-1)}
                    >
                        ← Go back
                    </button>

                    <Link to={homePath} className="btn not-found-link">
                        {homeLabel} →
                    </Link>
                </div>
            </section>
        </main>
    )
}
