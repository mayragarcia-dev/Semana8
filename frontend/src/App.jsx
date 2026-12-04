import { useEffect, useState } from 'react'
import AppHeader from './components/AppHeader.jsx'
import CatalogPage from './components/CatalogPage.jsx'
import ExamManagement from './components/ExamManagement.jsx'
import LoginPage from './components/LoginPage.jsx'
import ProductFormPage from './components/ProductFormPage.jsx'
import { logout } from './services/authService.js'
import './styles/catalog.css'
import './styles/auth.css'

function readSession() {
  try {
    const token = window.localStorage.getItem('authToken')
    const user = JSON.parse(window.localStorage.getItem('authUser') || 'null')
    return token && user ? { token, user } : null
  } catch {
    return null
  }
}

export default function App() {
  const [route, setRoute] = useState(window.location.hash)
  const [session, setSession] = useState(readSession)

  useEffect(() => {
    const syncRoute = () => setRoute(window.location.hash)
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  const isExams = route.startsWith('#/exams')
  const productId = /^#\/catalog\/(\d+)\/edit$/.exec(route)?.[1]
  const isProductForm = route === '#/catalog/new' || Boolean(productId)

  function handleLogin(nextSession) {
    window.localStorage.setItem('authToken', nextSession.token)
    window.localStorage.setItem('authUser', JSON.stringify(nextSession.user))
    setSession(nextSession)
    window.location.hash = '/catalog'
  }

  async function handleLogout() {
    try { await logout() } catch { /* Clear the local session even when the API is unavailable. */ }
    window.localStorage.removeItem('authToken')
    window.localStorage.removeItem('authUser')
    setSession(null)
  }

  function handleSectionChange(nextSection) {
    window.location.hash = nextSection === 'exams' ? '/exams' : '/catalog'
  }

  let page = <CatalogPage />
  if (isExams) page = <ExamManagement />
  if (isProductForm) page = <ProductFormPage key={route} productId={productId} />

  return <div className="catalog-shell">
    <AppHeader user={session?.user} section={isExams ? 'exams' : 'catalog'} onSectionChange={handleSectionChange} onLogout={handleLogout} />
    {session ? page : <LoginPage onLogin={handleLogin} />}
  </div>
}
