import { useLocation } from 'react-router-dom'
import AppRouter from './router/AppRouter'
import { useAuth } from './providers/useAuth'
import { AppFooter, AppHeader, WorkspaceSidebar } from '../shared/components/ui'

import '../styles/App.css'

function App() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const isWorkspace = /^\/(profile|admin|instructor|become-instructor)/.test(location.pathname)

  return (
    <div className="ui-app-shell">
      <AppHeader user={user} logout={logout} />
      <div className={`ui-container ui-layout${isWorkspace && user ? ' ui-layout--workspace' : ''}`}>
        {isWorkspace && user && <WorkspaceSidebar user={user} />}
        <main className="page-content">
          <AppRouter />
        </main>
      </div>
      <AppFooter />
    </div>
  )
}

export default App