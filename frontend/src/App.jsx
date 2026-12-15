import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"

import { AuthProvider } from "./context/authContext"

import ProtectedRoute from "./components/ProtectedRoute.jsx"

import AppLayout from "./layout/AppLayout.jsx"

import LoginPage from "./pages/Loginpage.jsx"

import Csite from "./pages/Csite.jsx"

import CDash from "./pages/CDash.jsx"

import Cintervention from "./pages/Cintervention.jsx"

import './App.css'

function App() {

  return (
    <AuthProvider>
      <BrowserRouter>

        <Routes>

          <Route path="/" element={<Navigate to="/login" replace />} />

          <Route path="/login" element={<LoginPage />} />

          {/* Client area: authenticated Client role only, rendered inside AppLayout (sidebar + Outlet) */}
          <Route element={<ProtectedRoute roles={['Client']} />}>
            <Route path="/client" element={<AppLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<CDash />} />
              <Route path="sites" element={<Csite />} />
              <Route path="interventions" element={<Cintervention />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
