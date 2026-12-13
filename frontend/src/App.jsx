import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"

import { AuthProvider, useAuth } from "./context/authContext"

import ProtectedRoute from "./components/ProtectedRoute.jsx"

import AppLayout from "./layout/AppLayout.jsx"

import LoginPage from "./pages/Loginpage.jsx"

import Csite from "./pages/Csite.jsx"

import CDash from "./pages/CDash.jsx"

import Cintervention from "./pages/Cintervention.jsx"

import TDash from "./pages/TDash.jsx"

import Tnearby from "./pages/Tnearby.jsx"

import Tinterventions from "./pages/Tinterventions.jsx"

import TinterventionDetail from "./pages/TinterventionDetail.jsx"

import NotFound from "./pages/NotFound.jsx"

import './App.css'

function RoleSwitch({ client, technician }) {
  const { user } = useAuth()
  return user?.role === 'Client' ? client : technician
}

function App() {

  return (
    <AuthProvider>
      <BrowserRouter>

        <Routes>

          <Route path="/login" element={<LoginPage />} />

          {/* Authenticated workspace shared under AppLayout (sidebar + Outlet) */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route
                path="/dashboard"
                element={<RoleSwitch client={<CDash />} technician={<TDash />} />}
              />
              <Route
                path="/interventions"
                element={<RoleSwitch client={<Cintervention />} technician={<Tinterventions />} />}
              />

              {/* Client-only routes */}
              <Route element={<ProtectedRoute roles={['Client']} />}>
                <Route path="/sites" element={<Csite />} />
              </Route>

              {/* Technician-only routes */}
              <Route element={<ProtectedRoute roles={['Technician']} />}>
                <Route path="/nearby" element={<Tnearby />} />
                <Route path="/interventions/:id" element={<TinterventionDetail />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
