import { Outlet } from "react-router-dom"

import SideBar from "../components/SideBar"

export default function AppLayout() {

    return (
        <div className="app">
            <SideBar />
            <main>
                <Outlet />
            </main>
        </div>
    )
}
