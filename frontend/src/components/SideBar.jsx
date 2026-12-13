import { NavLink, useNavigate } from "react-router-dom"

import { useAuth } from "../context/authContext"


export default function SideBar() {

const clientLinks=[{
        to: '/dashboard',
        label: 'Dashboard' },
    {
        to: '/sites',
        label: 'Sites'
    },
    {
        to: '/interventions',
        label: 'Interventions'
    }
]
const technicianLinks = [{
        to: '/dashboard',
        label: 'Dashboard'
    },
    {
        to: '/nearby',
        label: 'Nearby interventions'
    },
    {
        to: '/interventions',
        label: 'My interventions'
    }
]

    const { user, logout } = useAuth()


    const navigate = useNavigate()


    const isClient = user.role === 'Client'


    const links = isClient ? clientLinks : technicianLinks


    const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`

    const handleLogout = function () {

        logout()

        navigate('/login')
    }

    return (
        <aside>

            <div className="brand">
                <b>GeoAssist</b>
            </div>

            <nav>
                {links.map((link) => (
                    <NavLink key={link.to} to={link.to} className="nav-link">

                        {link.label}
                        
                    </NavLink>
                ))}
            </nav>

            <div className="side-bottom">
                <div className="user">
                    <div className="avatar">{initials.toUpperCase()}</div>
                    <div>
                        <b>{user.firstName} {user.lastName}</b>
                        <div className="muted">{user.email}</div>
                    </div>
                </div>
                <button className="btn btn-secondary" onClick={handleLogout}>
                    Log out
                </button>
            </div>
        </aside>

    )
}
