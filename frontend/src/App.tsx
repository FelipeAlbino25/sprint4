import { useState } from 'react'
import { clearSession, loadSession, saveSession, type UserSession } from './lib/auth'
import { LoginPage } from './pages/LoginPage'
import { OwnerDashboard } from './pages/OwnerDashboard'
import { PractitionerCatalog } from './pages/PractitionerCatalog'
import { ProfilePortal } from './pages/ProfilePortal'

function App() {
  const [user, setUser] = useState<UserSession | null>(() => loadSession())

  function handleLogin(session: UserSession) {
    saveSession(session)
    setUser(session)
  }

  function handleLogout() {
    clearSession()
    setUser(null)
  }

  if (!user) return <LoginPage onLogin={handleLogin} />
  if (user.perfil === 'PRATICANTE')
    return <PractitionerCatalog key={user.id} user={user} onLogout={handleLogout} />
  if (user.perfil !== 'PROPRIETARIO')
    return <ProfilePortal user={user} onLogout={handleLogout} />

  return <OwnerDashboard key={user.id} user={user} onLogout={handleLogout} />
}

export default App
