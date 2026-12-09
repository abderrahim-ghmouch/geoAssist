import {useState} from "react";

import {login} from '../services/authservice'

import "../App.css"




export function LoginForm() {

  const [email,setEmail]=useState('')
  
  const [password, setPassword]=useState('')
  
  const handelSubmit = function (e) {
    

    e.preventDefault()

    login({ email, password })
  }

  return (
    <form className="login-form" onSubmit={handelSubmit}>
     
      console.log('hello')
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

      <button type="submit" className="login-button">
        Sign in
        <span>→</span>
      </button>
    </form>
  );
}
