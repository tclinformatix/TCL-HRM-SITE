/*
 * Shows FCM web push notifications while no tab of the app is visible.
 *
 * Registered by src/utils/webPush.js under its own scope, so it never controls
 * the app's pages. A visible tab already gets the notification over the
 * WebSocket, so nothing is shown then (no double notification).
 */

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

const appWindows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch (e) {
    return
  }

  event.waitUntil(
    (async () => {
      const windows = await appWindows()
      if (windows.some((client) => client.visibilityState === 'visible')) return

      const notification = payload.notification || {}
      const data = payload.data || {}
      const link = (payload.fcmOptions && payload.fcmOptions.link) || data.link || '/'

      await self.registration.showNotification(notification.title || data.title || 'Notification', {
        body: notification.body || data.body || '',
        icon: notification.icon || '/favicon.ico',
        // A repeat of the same notification replaces the earlier one.
        tag: data.notification_id || undefined,
        data: { link },
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const raw = (event.notification.data && event.notification.data.link) || '/'

  event.waitUntil(
    (async () => {
      let url
      try {
        url = new URL(raw, self.location.origin)
      } catch (e) {
        url = new URL('/', self.location.origin)
      }
      const windows = await appWindows()
      const sameUrl = windows.find((client) => client.url === url.href)
      if (sameUrl) return sameUrl.focus()
      return self.clients.openWindow(url.href)
    })(),
  )
})
