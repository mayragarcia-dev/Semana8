export default function AppHeader({ user, route, cartCount, onLogout }) {
  const active = (path) => route === path ? 'page' : undefined

  return <header className="app-header">
    <a className="app-brand" href="#/catalog">Tienda</a>
    <nav className="workspace-nav" aria-label="Secciones">
      <a aria-current={active('/catalog')} href="#/catalog">Catálogo</a>
      <a aria-current={active('/cart')} href="#/cart">Carrito ({cartCount})</a>
      <a aria-current={active('/orders')} href="#/orders">Mis pedidos</a>
      {user && <a aria-current={active('/exams')} href="#/exams">Exámenes</a>}
    </nav>
    {user
      ? <div className="user-menu"><span className="user-name">{user.username}</span><button type="button" onClick={onLogout}>Salir</button></div>
      : <a href="#/login" aria-current={active('/login')}>Iniciar sesión</a>}
  </header>
}
