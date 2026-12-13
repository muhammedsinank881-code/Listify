import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useAuth } from './useAuth.js'
import { queryKeys } from '../queries/queryKeys.js'
import { fetchUpcomingReminders } from '../services/taskService.js'
import {
  registerNotificationServiceWorker,
  showTaskReminder,
} from '../services/notifications.js'
import { getApiErrorMessage } from '../utils/apiError.js'

const reminderRefreshInterval = 60 * 1000

export function useTaskReminders() {
  const queryClient = useQueryClient()
  const { currentUser } = useAuth()
  const userId = currentUser?.id

  const remindersQuery = useQuery({
    queryKey: queryKeys.reminders(userId),
    queryFn: fetchUpcomingReminders,
    enabled: Boolean(userId),
    staleTime: 15_000,
    refetchInterval: reminderRefreshInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  useEffect(() => {
    if (!userId || !('serviceWorker' in navigator)) return

    registerNotificationServiceWorker().catch((error) => {
      console.warn('Task reminder service worker registration failed.', error)
    })
  }, [userId])

  useEffect(() => {
    if (!userId) return undefined

    const refreshReminders = () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reminders(userId) })
    }

    window.addEventListener(
      'listify:notification-permission',
      refreshReminders,
    )
    return () =>
      window.removeEventListener(
        'listify:notification-permission',
        refreshReminders,
      )
  }, [queryClient, userId])

  useEffect(() => {
    if (!remindersQuery.isError) return

    toast.error(
      getApiErrorMessage(
        remindersQuery.error,
        'Unable to load scheduled task reminders.',
      ),
      { toastId: `reminders-error-${userId}` },
    )
  }, [remindersQuery.error, remindersQuery.isError, userId])

  useEffect(() => {
    if (
      !userId ||
      !remindersQuery.data ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return undefined
    }

    const timers = remindersQuery.data.map((reminder) => {
      const delay = Math.max(0, new Date(reminder.reminderAt).getTime() - Date.now())

      return window.setTimeout(() => {
        showTaskReminder(userId, reminder).catch((error) => {
          console.error('Unable to display a scheduled task reminder.', error)
        })
      }, delay)
    })

    return () => timers.forEach(window.clearTimeout)
  }, [remindersQuery.data, userId])
}
