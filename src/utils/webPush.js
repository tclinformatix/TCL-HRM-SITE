/**
 * Browser push notifications through Firebase Cloud Messaging.
 *
 * While a tab is open, notifications arrive over the WebSocket
 * (AppNotificationContext). FCM covers the rest: a closed or background tab.
 *
 * The browser's FCM token is sent to HRM with a token refresh
 * (`fcm_token`, `device_type: 'web'`, ...), which records it under this
 * login's session. Logging out ends that session on the server, which also
 * switches the token off, so nothing more is needed here at logout.
 *
 * Needs the web app config and the Web Push (VAPID) key in NEXT_PUBLIC_FIREBASE_*.
 * Without them, everything here is a no-op.
 */
import { secureTokenManager, refreshSession, REFRESH_OK } from '@/utils/secureTokenManager'

const isBrowser = typeof window !== 'undefined'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}
const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY

const SW_URL = '/firebase-messaging-sw.js'
// Its own scope, so the worker never controls (or caches) the app's pages.
const SW_SCOPE = '/firebase-cloud-messaging-push-scope'

// Which token was last sent to HRM, and for which login session. Cleared with
// the user's other keys at sign-in/sign-out (sessionCache USER_LOCAL_KEYS).
export const REGISTRATION_KEY = 'fcm_web_registration'
const DEVICE_ID_KEY = 'fcm_web_device_id'
const DISMISSED_KEY = 'fcm_web_prompt_dismissed'

const safely = (fn, fallback = null) => {
  try {
    return fn()
  } catch {
    return fallback
  }
}

export const isWebPushConfigured = () =>
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.messagingSenderId &&
    firebaseConfig.appId && VAPID_KEY)

let supportPromise = null

/** True when this browser can receive FCM web push and the app is configured for it. */
export const isWebPushSupported = () => {
  if (!supportPromise) {
    supportPromise = (async () => {
      if (!isBrowser || !isWebPushConfigured() || !window.isSecureContext) return false
      if (!('serviceWorker' in navigator) || !('Notification' in window)) return false
      try {
        const { isSupported } = await import('firebase/messaging')
        return await isSupported()
      } catch {
        return false
      }
    })()
  }
  return supportPromise
}

export const notificationPermission = () => (isBrowser && 'Notification' in window ? Notification.permission : 'denied')

export const isPromptDismissed = () => Boolean(safely(() => localStorage.getItem(DISMISSED_KEY)))
export const dismissPrompt = () => safely(() => localStorage.setItem(DISMISSED_KEY, '1'))

let messagingPromise = null

const getMessagingInstance = () => {
  if (!messagingPromise) {
    messagingPromise = (async () => {
      const [{ initializeApp, getApps }, { getMessaging }] = await Promise.all([
        import('firebase/app'),
        import('firebase/messaging'),
      ])
      const app = getApps()[0] || initializeApp(firebaseConfig)
      return getMessaging(app)
    })()
  }
  return messagingPromise
}

/**
 * This install's id: its Firebase Installation ID (FID), the identity FCM
 * itself keys tokens on. It survives token rotation and resets with the
 * site's storage, so HRM can switch off the predecessor token of the same
 * install. Falls back to a locally generated id if Installations fails.
 */
const getDeviceId = async () => {
  try {
    const [{ getApps }, { getInstallations, getId }] = await Promise.all([
      import('firebase/app'),
      import('firebase/installations'),
    ])
    const app = getApps()[0]
    if (app) {
      const fid = await getId(getInstallations(app))
      if (fid) return fid
    }
  } catch {
    // fall through to the local id
  }
  let id = safely(() => localStorage.getItem(DEVICE_ID_KEY))
  if (!id) {
    id = safely(() => crypto.randomUUID(), null) || `${Date.now()}-${Math.random().toString(36).slice(2)}`
    safely(() => localStorage.setItem(DEVICE_ID_KEY, id))
  }
  return id
}

const getDeviceName = () => {
  const ua = navigator.userAgent || ''
  const browser = /Edg\//.test(ua) ? 'Edge'
    : /OPR\//.test(ua) ? 'Opera'
      : /Firefox\//.test(ua) ? 'Firefox'
        : /Chrome\//.test(ua) ? 'Chrome'
          : /Safari\//.test(ua) ? 'Safari'
            : 'Browser'
  const platform = navigator.userAgentData?.platform || navigator.platform || ''
  return platform ? `${browser} on ${platform}` : browser
}

/** The login session id (`sid` claim) of the current access token. */
const currentSessionId = () => {
  const token = secureTokenManager.getToken('access_token')
  if (!token) return null
  return safely(() => {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(base64)).sid || null
  })
}

let syncPromise = null

/**
 * Send this browser's FCM token to HRM if it has not been sent for the current
 * login yet. Only acts once notification permission is granted.
 */
export const syncWebPushDevice = () => {
  if (syncPromise) return syncPromise
  syncPromise = (async () => {
    try {
      if (notificationPermission() !== 'granted' || !(await isWebPushSupported())) return false

      const registration = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE })
      const messaging = await getMessagingInstance()
      const { getToken } = await import('firebase/messaging')
      const fcmToken = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration })
      if (!fcmToken) return false

      // Already sent for this login? A new tab may not hold an access token
      // yet; then the refresh below both gets one and registers the device.
      const stored = safely(() => localStorage.getItem(REGISTRATION_KEY))
      const sid = currentSessionId()
      if (sid && stored === `${sid}:${fcmToken}`) return true

      const outcome = await refreshSession({
        fcm_token: fcmToken,
        device_type: 'web',
        device_id: await getDeviceId(),
        device_name: getDeviceName(),
      })
      if (outcome !== REFRESH_OK) return false
      // The refresh keeps the login's session id, now readable from the new token.
      const newSid = currentSessionId()
      if (newSid) safely(() => localStorage.setItem(REGISTRATION_KEY, `${newSid}:${fcmToken}`))
      return true
    } catch (error) {
      console.warn('Web push registration failed:', error)
      return false
    } finally {
      syncPromise = null
    }
  })()
  return syncPromise
}

/**
 * Ask for notification permission (call from a click: Firefox and Safari
 * refuse the prompt otherwise), then register. Resolves to the permission.
 */
export const enableWebPush = async () => {
  if (!(await isWebPushSupported())) return 'unsupported'
  const permission = await Notification.requestPermission()
  if (permission === 'granted') await syncWebPushDevice()
  return permission
}
