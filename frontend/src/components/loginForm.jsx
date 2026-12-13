import {useState} from "react";

import { useNavigate, useLocation } from "react-router-dom";

import { useAuth } from '../context/authContext'

import { HOME_BY_ROLE } from './ProtectedRoute'

import { getErrorMessage } from '../services/api'

import "../App.css"




export function LoginForm() {

  const [email,setEmail]=useState('')
  
  const [password, setPassword]=useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  
  const handelSubmit = async function (e) {
    

    e.preventDefault()

    setError('')
    setSubmitting(true)

    try {
      const user = await login(email, password)

      const home = HOME_BY_ROLE[user.role]

      if (!home) {
        logout()
        setError('No workspace is available for your role yet.')
        return
      }

      // Go back to the page that required authentication, if it belongs to this role
      const from = location.state?.from?.pathname
      navigate(from && from.startsWith(home.split('/').slice(0, 2).join('/')) ? from : home, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="login-form" onSubmit={handelSubmit}>
     
        <div className="form-group">
       
          <label htmlFor="email">Email address</label>

        <input type="email" id="email" name="email" value={email} placeholder="name@company.com" autoComplete="email"
        
        onChange={e=>setEmail(e.target.value)}
        />
      
           </div>

        <div className="form-group">

       <label htmlFor="password">Password</label>

        <input
          type="password"
          id="password"
          name="password"
          placeholder="Enter your password"

          value={password }
          
         onChange ={e=>setPassword(e.target.value)}
        />
      </div>
      {error && <p role="alert">{error}</p>}

      <button type="submit" className="login-button" disabled={submitting}>
        {submitting ? 'Signing in…' : 'Sign in'}
        <span>→</span>
      </button>
    </form>
  );
}
