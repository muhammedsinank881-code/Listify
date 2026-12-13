import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import Dashboard from '../pages/Dashboard.jsx'
import Login from '../pages/Login.jsx'
import NewTask from '../pages/NewTask.jsx'
import NotFound from '../pages/NotFound.jsx'
import Register from '../pages/Register.jsx'

function ProtectedRoute({ children }) {
  const { currentUser, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="auth-loading" role="status">
        Checking your session...
      </div>
    )
  }

  return currentUser ? children : <Navigate to="/login" replace />
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks/new"
          element={
            <ProtectedRoute>
              <NewTask />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks/:taskId/edit"
          element={
            <ProtectedRoute>
              <NewTask />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}
