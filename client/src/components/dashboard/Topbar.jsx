import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, LogOut, UserRound } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.js'
import ThemeToggle from '../common/ThemeToggle.jsx'

function Topbar() {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const handleLogout = async () => {
    setLogoutError('')

    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      setLogoutError(
        error.response?.data?.message || 'Unable to sign out. Please try again.',
      )
    }
  }

  const initials = currentUser?.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <header className="workspace-topbar">
      <div className="topbar-actions">
        <ThemeToggle />
        <button type="button" aria-label="Notifications" title="Notifications">
          <Bell size={17} fill="currentColor" />
        </button>
        <div className="profile-area">
          <button
            className="profile-avatar"
            type="button"
            aria-label="Open profile"
            aria-expanded={isProfileOpen}
            title={currentUser?.name || 'Profile'}
            onClick={() => setIsProfileOpen((open) => !open)}
          >
            {initials || <UserRound size={19} />}
          </button>
          {isProfileOpen && (
            <div className="profile-menu">
              <strong>{currentUser?.name}</strong>
              <span>{currentUser?.email}</span>
              <button type="button" onClick={handleLogout}>
                <LogOut size={15} />
                Sign out
              </button>
              {logoutError && <p role="alert">{logoutError}</p>}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Topbar
