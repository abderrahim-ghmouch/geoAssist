import "../App.css"

import { LoginForm } from "../components/loginForm"

function LoginPage() {
  return (
    <main className="login-page">
      <section className="login-container">
        <header className="login-header">
          <div className="login-logo">G</div>
          <span className="login-brand">GEOASSIST</span>
        </header>

        <div className="login-content">
          <div className="login-heading">
            <span className="login-subtitle">WELCOME BACK</span>
            <h1>Sign in to your account</h1>
            <p>Access your workspace and manage your interventions.</p>
          </div>

       <LoginForm/>
        </div>

        
        <footer className="login-footer">
          <p>
            GEOASSIST <span>·</span> Field operations management
          </p>
          <p>©2026 GeoAssist.All rights reserved.</p>
        </footer>
      </section>
    </main>
  );
}

export default LoginPage;
