self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const destination = new URL(
    event.notification.data?.url || '/dashboard',
    self.location.origin,
  ).href

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(
      (clients) => {
        const existingClient = clients.find((client) => {
          try {
            return new URL(client.url).origin === self.location.origin
          } catch {
            return false
          }
        })

        if (existingClient) {
          return existingClient.focus().then(() => existingClient.navigate(destination))
        }

        return self.clients.openWindow(destination)
      },
    ),
  )
})
