import {BrowserRouter,Routes,Route,Navigate} from "react-router-dom"

import { AuthProvider } from "./context/authContext"
import LoginPage from "./pages/Loginpage"

import './App.css'

function App(){

  return (  
      <AuthProvider>
    <BrowserRouter>
    

      <Routes>

      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/login" element={<LoginPage/>} />
      
      </Routes>
    </BrowserRouter>
      </AuthProvider>
  )
}

export default App
