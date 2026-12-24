import { Link, NavLink, useLocation } from 'react-router-dom'
import AppRouter from './router/AppRouter'
import { useAuth } from './providers/AuthProvider'

import '../styles/App.css'

function AppHeader() {
  const { user, logout } = useAuth()

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="site-brand" to="/">
          <span className="site-brand__mark">L</span>
          <span>Learnly</span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/instructors">Instructors</NavLink>
          {user ? (
            <>
              <NavLink to="/profile">My profile</NavLink>
              <button className="site-nav__logout" type="button" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <Link className="site-nav__signup" to="/register">Get started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

function WorkspaceSidebar() {
  const { user } = useAuth()
  const location = useLocation()
  const isWorkspace = /^\/(profile|admin|instructor|become-instructor)/.test(location.pathname)

  if (!isWorkspace || !user) return null

  return (
    <aside className="workspace-sidebar">
      <p className="workspace-sidebar__eyebrow">Workspace</p>
      <nav aria-label="Workspace navigation">
        <NavLink to="/profile">My profile</NavLink>
        {user.roles.includes('INSTRUCTOR') && <NavLink to="/instructor/courses">My courses</NavLink>}
        {!user.roles.includes('INSTRUCTOR') && <NavLink to="/become-instructor">Become an instructor</NavLink>}
        {user.roles.includes('ADMIN') && <NavLink to="/admin" end>Admin area</NavLink>}
        {user.roles.includes('ADMIN') && (
          <NavLink to="/admin/instructor-applications">Instructor applications</NavLink>
        )}
      </nav>
    </aside>
  )
}

function App() {
  const { user } = useAuth()
  const location = useLocation()
  const isWorkspace = /^\/(profile|admin|instructor|become-instructor)/.test(location.pathname)

  return (
    <div className="app-shell">
      <AppHeader />
      <div className={`site-main${isWorkspace && user ? ' site-main--workspace' : ''}`}>
        <WorkspaceSidebar />
        <main className="page-content">
          <AppRouter />
        </main>
      </div>
      <footer className="site-footer">
        <div className="site-footer__inner">
          <Link className="site-brand site-brand--footer" to="/">
            <span className="site-brand__mark">L</span>
            <span>Learnly</span>
          </Link>
          <span>Keep learning, one step at a time.</span>
          <Link to="/instructors">Meet our instructors</Link>
        </div>
      </footer>
    </div>
  )
}

export default App