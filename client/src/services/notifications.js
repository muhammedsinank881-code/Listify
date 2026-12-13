const notificationStoragePrefix = 'listify:reminder:'
const notificationMaxAgeMs = 30 * 24 * 60 * 60 * 1000
const claimedInMemory = new Set()

function getStorageKey(userId, reminder) {
  return `${notificationStoragePrefix}${userId}:${reminder.id}:${reminder.reminderAt}`
}

function pruneOldClaims(now) {
  for (let index = localStorage.length - 1; index >= 0; index -= 1) {
    const key = localStorage.key(index)
    if (!key?.startsWith(notificationStoragePrefix)) continue

    const claimedAt = Number(localStorage.getItem(key))
    if (Number.isFinite(claimedAt) && now - claimedAt > notificationMaxAgeMs) {
      localStorage.removeItem(key)
    }
  }
}

async function claimNotification(key) {
  const claim = () => {
    const now = Date.now()
    pruneOldClaims(now)
    if (localStorage.getItem(key)) return false
    localStorage.setItem(key, String(now))
    return true
  }

  try {
    if (navigator.locks?.request) {
      return await navigator.locks.request(key, claim)
    }

    return claim()
  } catch (error) {
    if (claimedInMemory.has(key)) return false
    claimedInMemory.add(key)
    console.warn('Persistent reminder de-duplication is unavailable.', error)
    return true
  }
}

export async function registerNotificationServiceWorker() {
  if (!('serviceWorker' in navigator)) return null

  return navigator.serviceWorker.register('/service-worker.js')
}

export async function showTaskReminder(userId, reminder) {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return false
  }

  const key = getStorageKey(userId, reminder)
  if (!(await claimNotification(key))) return false

  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    const options = {
      body: reminder.description || 'A task you scheduled is due.',
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      tag: key,
      renotify: false,
      data: { url: '/dashboard', taskId: reminder.id },
    }

    if (registration?.showNotification) {
      await registration.showNotification(reminder.title, options)
    } else {
      new Notification(reminder.title, options)
    }
    return true
  } catch (error) {
    try {
      localStorage.removeItem(key)
    } catch {
      claimedInMemory.delete(key)
    }
    throw error
  }
}
