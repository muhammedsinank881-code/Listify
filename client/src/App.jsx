import { ToastContainer } from 'react-toastify'
import { QueryClientProvider } from '@tanstack/react-query'
import { AppRoutes } from './routes/AppRoutes.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { TaskProvider } from './context/TaskContext.jsx'
import { queryClient } from './queries/queryClient.js'
import TaskReminderManager from './components/common/TaskReminderManager.jsx'
import { useTheme } from './hooks/useTheme.js'

function App() {
  const { theme } = useTheme()

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TaskReminderManager />
        <TaskProvider>
          <AppRoutes />
        </TaskProvider>
        <ToastContainer theme={theme} />
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
