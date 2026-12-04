export default function AppHeader({ user, section, onSectionChange, onLogout }) {
  return <header className="app-header">
    <a className="app-brand" href="#/catalog">Tienda · Catálogo</a>
    {user ? <>
      <nav className="workspace-nav" aria-label="Secciones">
        <a className={section === 'catalog' ? 'active' : ''} href="#/catalog" onClick={() => onSectionChange('catalog')}>Catálogo</a>
        <a className={section === 'exams' ? 'active' : ''} href="#/exams" onClick={() => onSectionChange('exams')}>Exámenes</a>
      </nav>
      <div className="user-menu"><span className="user-name">{user.username}</span><button type="button" onClick={onLogout}>Salir</button></div>
    </> : <span className="header-caption">Inicia sesión para continuar</span>}
  </header>
}
