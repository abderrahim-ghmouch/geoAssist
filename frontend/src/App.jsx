import {BrowserRouter,Routes,Route,Navigate} from "react-router-dom"

import LoginPage from "./pages/Loginpage"

import './App.css'

function App(){

  return (  
    <BrowserRouter>
    
      <Routes>

      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/login" element={<LoginPage/>} />
      
      </Routes>
    </BrowserRouter>
  )
}

export default App
