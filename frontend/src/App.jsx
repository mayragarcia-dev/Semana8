import { useEffect, useState } from 'react'
import AppHeader from './components/AppHeader.jsx'
import CartPage from './components/CartPage.jsx'
import CatalogPage from './components/CatalogPage.jsx'
import ExamManagement from './components/ExamManagement.jsx'
import LoginPage from './components/LoginPage.jsx'
import OrdersPage from './components/OrdersPage.jsx'
import ProductDetailPage from './components/ProductDetailPage.jsx'
import ProductFormPage from './components/ProductFormPage.jsx'
import { useCart } from './hooks/useCart.js'
import { hasAccessToken } from './services/apiClient.js'
import { logout } from './services/authService.js'
import './styles/catalog.css'
import './styles/auth.css'
import './styles/shop.css'

function readSession() {
  try {
    const user = JSON.parse(window.localStorage.getItem('authUser') || 'null')
    return hasAccessToken() && user ? { user } : null
  } catch {
    return null
  }
}

const loginTargets = { cart: '/cart', orders: '/orders', exams: '/exams' }

export default function App() {
  const [route, setRoute] = useState(window.location.hash)
  const [session, setSession] = useState(readSession)
  const [created, setCreated] = useState(null)
  const cart = useCart()
  const [path, query] = route.slice(1).split('?')
  const productId = /^\/catalog\/(\d+)$/.exec(path)?.[1]
  const editId = /^\/catalog\/(\d+)\/edit$/.exec(path)?.[1]
  const isProductForm = path === '/catalog/new' || Boolean(editId)
  const protectedRoute = ['/orders', '/exams'].includes(path) || isProductForm

  useEffect(() => {
    function syncRoute() { setRoute(window.location.hash) }
    function clearSession() {
      window.localStorage.removeItem('authUser')
      setSession(null)
      setCreated(null)
    }
    window.addEventListener('hashchange', syncRoute)
    window.addEventListener('shop-session-expired', clearSession)
    return () => {
      window.removeEventListener('hashchange', syncRoute)
      window.removeEventListener('shop-session-expired', clearSession)
    }
  }, [])

  useEffect(() => {
    if (!session && protectedRoute) {
      const target = isProductForm ? 'catalog' : path.slice(1)
      window.location.replace(`#/login?next=${target}`)
    }
  }, [session, protectedRoute, path, isProductForm])

  function handleLogin(user) {
    window.localStorage.setItem('authUser', JSON.stringify(user))
    setSession({ user })
    const next = new URLSearchParams(query).get('next')
    window.location.hash = Object.hasOwn(loginTargets, next) ? loginTargets[next] : '/catalog'
  }

  async function handleLogout() {
    try { await logout() } catch { /* Clear the local session if the API is unavailable. */ }
    window.localStorage.removeItem('authUser')
    setSession(null)
    setCreated(null)
  }

  function handleCreated(order) {
    setCreated(order)
    window.location.hash = '/orders'
  }

  let page = <CatalogPage canManage={Boolean(session?.user.is_staff)} />
  if (productId) page = <ProductDetailPage key={productId} id={productId} cart={cart} />
  if (path === '/cart') page = <CartPage cart={cart} user={session?.user} onCreated={handleCreated} />
  if (path === '/orders' && session) page = <OrdersPage key={session.user.id} created={created} />
  if (path === '/exams' && session) page = <ExamManagement />
  if (isProductForm && session?.user.is_staff) page = <ProductFormPage key={route} productId={editId} />
  if (isProductForm && session && !session.user.is_staff) page = <main className="catalog-page"><p className="catalog-error" role="alert">Solo el personal de la tienda puede administrar productos.</p></main>
  if (path === '/login' || (!session && protectedRoute)) page = <LoginPage onLogin={handleLogin} />

  return <div className="catalog-shell">
    <AppHeader user={session?.user} route={path} cartCount={cart.count} onLogout={handleLogout} />
    {page}
  </div>
}
