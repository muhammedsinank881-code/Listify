import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, LogOut, UserRound } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.js'
import { useTaskList } from '../../hooks/useTaskQueries.js'
import { useTasks } from '../../hooks/useTasks.js'
import { getLocalDateKey } from '../../utils/date.js'
import ThemeToggle from '../common/ThemeToggle.jsx'

function Topbar() {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const { setSelectedDate } = useTasks()
  const today = getLocalDateKey()
  const incompleteTasksQuery = useTaskList({
    date: today,
    completed: false,
  })
  const incompleteTasks = incompleteTasksQuery.tasks
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const handleLogout = async () => {
    setLogoutError('')

    try {
      await logout()
      navigate('/', { replace: true })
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

  const openNotifications = () => {
    setIsNotificationsOpen((open) => !open)
    setIsProfileOpen(false)
  }

  const openProfile = () => {
    setIsProfileOpen((open) => !open)
    setIsNotificationsOpen(false)
  }

  const openTask = (task) => {
    setSelectedDate(task.dueDate)
    setIsNotificationsOpen(false)
    navigate('/dashboard')
  }

  return (
    <header className="workspace-topbar">
      <div className="topbar-actions">
        <ThemeToggle />
        <div className="notification-area">
          <button
            className="notification-button"
            type="button"
            aria-label="Notifications"
            aria-expanded={isNotificationsOpen}
            title="Notifications"
            onClick={openNotifications}
          >
            <Bell size={17} fill="currentColor" />
            {incompleteTasks.length > 0 && (
              <span className="notification-dot" aria-hidden="true" />
            )}
          </button>
          {isNotificationsOpen && (
            <div className="notification-menu">
              <strong>Unfinished tasks</strong>
              <span>Today</span>
              {incompleteTasksQuery.isPending ? (
                <p className="notification-empty">Loading tasks...</p>
              ) : incompleteTasksQuery.isError ? (
                <p className="notification-error" role="alert">
                  Unable to load tasks.
                </p>
              ) : incompleteTasks.length === 0 ? (
                <p className="notification-empty">No unfinished tasks.</p>
              ) : (
                <div className="notification-task-list">
                  {incompleteTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => openTask(task)}
                    >
                      <span>{task.title}</span>
                      <span>View</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="profile-area">
          <button
            className="profile-avatar"
            type="button"
            aria-label="Open profile"
            aria-expanded={isProfileOpen}
            title={currentUser?.name || 'Profile'}
            onClick={openProfile}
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
