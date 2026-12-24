import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Button } from './Button'

const join = (...values) => values.filter(Boolean).join(' ')

export function AppHeader({ user, logout }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <header className="ui-header">
      <div className="ui-container ui-header__inner">
        <Link className="ui-brand" to="/" onClick={close}>
          <span className="ui-brand__mark" aria-hidden="true">L</span>
          <span>Learnly</span>
        </Link>
        <Button
          variant="ghost"
          icon
          className="ui-nav__toggle"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="primary-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? '×' : '☰'}
        </Button>
        <nav
          id="primary-navigation"
          className={join('ui-nav', open && 'ui-nav--open')}
          aria-label="Primary navigation"
        >
          <NavLink to="/" end onClick={close}>Home</NavLink>
          <NavLink to="/courses" onClick={close}>Courses</NavLink>
          <NavLink to="/instructors" onClick={close}>Instructors</NavLink>
          {user ? (
            <>
              <NavLink to="/my-learning" onClick={close}>My learning</NavLink>
              <NavLink to="/profile" onClick={close}>Profile</NavLink>
              {user.roles.includes('INSTRUCTOR') && (
                <NavLink to="/instructor/courses" onClick={close}>Instructor</NavLink>
              )}
              {user.roles.includes('ADMIN') && (
                <NavLink to="/admin" onClick={close}>Admin</NavLink>
              )}
              <Button variant="ghost" onClick={() => { close(); logout() }}>Log out</Button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Log in</NavLink>
              <NavLink className="ui-button ui-button--primary" to="/register" onClick={close}>Get started</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

export function WorkspaceSidebar({ user }) {
  if (!user) return null

  return (
    <aside className="ui-sidebar">
      <p className="ui-sidebar__label">Workspace</p>
      <nav className="ui-sidebar__nav" aria-label="Workspace navigation">
        <NavLink to="/profile">Profile</NavLink>
        <NavLink to="/my-learning">My learning</NavLink>
        {user.roles.includes('INSTRUCTOR') ? (
          <NavLink to="/instructor/courses">My courses</NavLink>
        ) : (
          <NavLink to="/become-instructor">Become an instructor</NavLink>
        )}
        {user.roles.includes('ADMIN') && (
          <>
            <NavLink to="/admin" end>Admin area</NavLink>
            <NavLink to="/admin/instructor-applications">Applications</NavLink>
            <NavLink to="/admin/courses">Course approvals</NavLink>
            <NavLink to="/admin/users">Users</NavLink>
          </>
        )}
      </nav>
    </aside>
  )
}

export function AppFooter() {
  return (
    <footer className="ui-footer">
      <div className="ui-container ui-footer__inner">
        <Link className="ui-brand" to="/">
          <span className="ui-brand__mark" aria-hidden="true">L</span>
          <span>Learnly</span>
        </Link>
        <span>Learn with clarity. Build skills with confidence.</span>
        <nav className="ui-footer__links" aria-label="Footer navigation">
          <Link to="/courses">Courses</Link>
          <Link to="/instructors">Instructors</Link>
          <Link to="/register">Join Learnly</Link>
        </nav>
      </div>
    </footer>
  )
}
