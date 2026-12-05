import { useState } from 'react'
import { login } from '../services/authService.js'
import '../styles/auth.css'

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const session = await login({ username, password })
      onLogin(session)
    } catch (requestError) {
      const responseError = requestError.response?.data?.detail
      const message = Array.isArray(responseError) ? responseError.join(' ') : responseError
      setError(message === 'No active account found with the given credentials'
        ? 'Usuario o contraseña incorrectos.'
        : message || 'No se pudo iniciar sesión. Revisa tus credenciales e inténtalo otra vez.')
    } finally {
      setSubmitting(false)
    }
  }

  return <main className="login-page">
    <form className="login-card" onSubmit={handleSubmit}>
      <p className="login-eyebrow">Acceso seguro</p>
      <h1>Iniciar sesión</h1>
      <p className="login-intro">Ingresa con tu cuenta para continuar.</p>
      <label>Usuario<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
      <label>Contraseña<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <p className="login-error" role="alert">{error}</p>}
      <button type="submit" disabled={submitting}>{submitting ? 'Validando…' : 'Ingresar'}</button>
    </form>
  </main>
}
