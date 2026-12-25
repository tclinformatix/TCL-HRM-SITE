/**
 * Session tokens for the HRM/ERP APIs.
 *
 * - The refresh token lives only in an HttpOnly cookie set by HRM
 *   (`/api/auth/`). Page scripts cannot read it, so an XSS bug can no longer
 *   carry away a long-lived credential. Refreshing sends the cookie.
 * - The access token (short-lived) is kept in memory, mirrored to this tab's
 *   sessionStorage so a reload does not force a refresh round trip. A new tab
 *   starts empty and gets its own access token from the cookie.
 * - `auth_session` in localStorage is only a hint ("someone is signed in on this
 *   browser"): it tells a new tab to try the cookie, and removing it logs other
 *   tabs out.
 *
 * This replaces storage that XOR-"encrypted" both tokens with a key kept right
 * next to them in localStorage — obfuscation, not protection.
 */
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { fetchWithTimeout } from '@/utils/fetchWithTimeout'
import { applyActiveHistoryQueryParams } from '@/utils/historyQueryScope'
import { clearAllUserCaches } from '@/utils/sessionCache'
import { toast } from 'react-hot-toast'

const isBrowser = typeof window !== 'undefined'

const ACCESS_KEY = 'sec_access_token'
const SESSION_HINT_KEY = 'auth_session'
// Server time minus this device's time, learnt from each token's `iat`.
const CLOCK_SKEW_KEY = 'auth_clock_skew_ms'
const JWT_SHAPE = /^[\w-]+\.[\w-]+\.[\w-]+$/

let memoryAccessToken = null

const safely = (fn, fallback = null) => {
  try {
    return fn()
  } catch (e) {
    return fallback
  }
}

/**
 * Parse JWT token to extract payload (no verification — for expiry/UI hints only).
 */
const parseJWT = (token) => {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    )
    return JSON.parse(jsonPayload)
  } catch (e) {
    return null
  }
}

/**
 * Expiry is judged on the server's clock, not this device's. A device whose
 * clock runs ahead of the server by more than the access lifetime saw every
 * fresh token as already expired and refreshed before every request, until the
 * refresh rate limit tripped and it was signed out.
 */
let clockSkewMs = null

const readClockSkew = () => {
  if (clockSkewMs === null) {
    clockSkewMs = Number(safely(() => localStorage.getItem(CLOCK_SKEW_KEY))) || 0
  }
  return clockSkewMs
}

const learnClockSkew = (token) => {
  const payload = parseJWT(token)
  if (!payload || !payload.iat) return
  clockSkewMs = payload.iat * 1000 - Date.now()
  safely(() => localStorage.setItem(CLOCK_SKEW_KEY, String(clockSkewMs)))
}

const serverNow = () => Date.now() + readClockSkew()

/**
 * Check if JWT token is expired (with 5-second grace buffer)
 */
export const isTokenExpired = (token) => {
  if (!token) return true

  const payload = parseJWT(token)
  if (!payload || !payload.exp) return true

  const expiryTime = payload.exp * 1000
  const currentTime = serverNow()
  const buffer = 5000 // 5 seconds

  return currentTime >= expiryTime - buffer
}

const readStoredAccessToken = () => {
  if (memoryAccessToken) return memoryAccessToken
  if (!isBrowser) return null
  const stored = safely(() => sessionStorage.getItem(ACCESS_KEY))
  // Values written by the old encrypted storage are not JWTs; drop them.
  if (stored && JWT_SHAPE.test(stored)) {
    memoryAccessToken = stored
    return stored
  }
  if (stored) safely(() => sessionStorage.removeItem(ACCESS_KEY))
  return null
}

const markSignedIn = () => safely(() => localStorage.setItem(SESSION_HINT_KEY, '1'))
const hasSessionHint = () => !!safely(() => localStorage.getItem(SESSION_HINT_KEY))

/**
 * Token storage. Only the access token is stored; `refresh_token` requests are
 * accepted and ignored so older call sites keep working.
 */
export const secureTokenManager = {
  setToken: (key, value) => {
    if (!isBrowser || !value || key !== 'access_token') return false
    memoryAccessToken = value
    learnClockSkew(value)
    safely(() => {
      sessionStorage.setItem(ACCESS_KEY, value)
      sessionStorage.setItem(`${ACCESS_KEY}_time`, Date.now().toString())
    })
    markSignedIn()
    return true
  },

  getRawToken: (key) => {
    if (!isBrowser || key !== 'access_token') return null
    return readStoredAccessToken()
  },

  getToken: (key) => {
    const token = secureTokenManager.getRawToken(key)
    if (!token || isTokenExpired(token)) return null
    return token
  },

  removeToken: (key) => {
    if (!isBrowser || key !== 'access_token') return
    memoryAccessToken = null
    safely(() => {
      sessionStorage.removeItem(ACCESS_KEY)
      sessionStorage.removeItem(`${ACCESS_KEY}_time`)
    })
  },

  hasValidToken: (key) => !!secureTokenManager.getToken(key),

  /**
   * Forget the session in this browser: tokens, the signed-in hint and every
   * cached answer about the user (permissions, menu, identity keys).
   */
  clearAll: () => {
    memoryAccessToken = null
    clearAllUserCaches()
    safely(() => localStorage.removeItem(SESSION_HINT_KEY))
  },

  getTokenAge: (key) => {
    if (!isBrowser || key !== 'access_token') return null
    const timestamp = safely(() => sessionStorage.getItem(`${ACCESS_KEY}_time`))
    if (!timestamp) return null
    return Date.now() - parseInt(timestamp, 10)
  },
}

const originalFetch = isBrowser && typeof window.fetch === 'function' ? window.fetch.bind(window) : null

/**
 * Ask HRM to end the login (revokes the refresh cookie and the session id).
 * Best effort: the local session is cleared regardless.
 */
export const revokeServerSession = async ({ timeoutMs = 3000 } = {}) => {
  if (!isBrowser || !originalFetch) return
  const headers = { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
  const accessToken = secureTokenManager.getToken('access_token')
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  try {
    await Promise.race([
      originalFetch(`${BaseURL}/api/auth/logout/`, {
        method: 'POST',
        credentials: 'include',
        keepalive: true,
        headers,
        body: '{}',
      }),
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ])
  } catch (e) {
    // The server-side session still ends when its tokens expire.
  }
}

/**
 * Handle session expiration with clean redirection preserving current path.
 *
 * `message` shows once on the sign-in page. `revoke` also ends the login on the
 * server (used when the app gives up on a session it still holds a cookie for,
 * e.g. permissions could not be loaded).
 */
export const handleSessionExpired = (redirect = true, { message = null, revoke = false } = {}) => {
  if (!isBrowser) return

  // Dismiss any existing toasts so user is redirected cleanly without error popups
  safely(() => toast.dismiss())

  if (revoke) revokeServerSession()
  secureTokenManager.clearAll()
  if (message) safely(() => sessionStorage.setItem('auth_notice', message))

  if (redirect) {
    const currentPath = window.location.pathname + window.location.search
    if (!currentPath.startsWith('/auth/')) {
      window.location.href = `/auth/sign-in?redirectTo=${encodeURIComponent(currentPath)}`
    }
  }
}

/**
 * Outcome of a refresh:
 * - `ok`: a new access token is stored.
 * - `ended`: HRM refused the cookie (expired, logged out, revoked, blocked);
 *   the session has been ended here too.
 * - `unavailable`: no answer (network, timeout, dev-server reload, 429, 5xx).
 *   Says nothing about the session, so it is kept and asked again later.
 *   Treating this as `ended` signed users out whenever the backend blinked.
 */
export const REFRESH_OK = 'ok'
export const REFRESH_ENDED = 'ended'
export const REFRESH_UNAVAILABLE = 'unavailable'

let refreshPromise = null

// After an unanswered refresh (network, 429, 5xx) the next real attempt waits
// this long, growing per failure. Without it every API call and poll tick sent
// its own refresh while the backend was down or rate limiting — a flood of
// failed auth requests that the host's abuse filter read as brute forcing.
const UNAVAILABLE_BACKOFF_MS = [15000, 30000, 60000, 120000]
let unavailableFailures = 0
let unavailableUntil = 0

const isOnAuthRoute = () => isBrowser && !!window.location?.pathname?.startsWith('/auth/')

/**
 * Refresh the access token with the HttpOnly refresh cookie (deduplicated).
 * Resolves to one of the REFRESH_* outcomes.
 *
 * No network call is made when this browser holds no session (never signed in,
 * signed out, or the cookie was refused): there is no cookie worth sending, and
 * asking anyway answered every API call and poll from a signed-out tab — or
 * from the sign-in page — with a refresh that could only 401.
 *
 * `extraBody` rides along with the refresh: the browser's FCM token
 * (`fcm_token`, `device_type`, ...) is registered this way. A refresh already
 * in flight is awaited first, so the extra fields are never dropped.
 */
export const refreshSession = (extraBody = null) => {
  if (refreshPromise) {
    return extraBody ? refreshPromise.then(() => refreshSession(extraBody)) : refreshPromise
  }

  if (isBrowser && !hasSessionHint()) {
    // A tab still holding a token was signed out elsewhere: end it here too.
    if (!isOnAuthRoute()) handleSessionExpired(true)
    return Promise.resolve(REFRESH_ENDED)
  }

  if (isBrowser && Date.now() < unavailableUntil) {
    return Promise.resolve(REFRESH_UNAVAILABLE)
  }

  const markUnavailable = () => {
    unavailableUntil = Date.now() + UNAVAILABLE_BACKOFF_MS[Math.min(unavailableFailures, UNAVAILABLE_BACKOFF_MS.length - 1)]
    unavailableFailures += 1
    return REFRESH_UNAVAILABLE
  }

  refreshPromise = (async () => {
    if (!isBrowser) return REFRESH_UNAVAILABLE
    try {
      const response = await fetchWithTimeout(`${BaseURL}/api/auth/token/refresh/`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify(extraBody || {}),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.access) {
          secureTokenManager.setToken('access_token', data.access)
          unavailableFailures = 0
          unavailableUntil = 0
          return REFRESH_OK
        }
        return markUnavailable()
      }

      // The login is over (expired, logged out elsewhere, revoked, blocked).
      // handleSessionExpired drops the session hint, so later calls stop here
      // without asking the server again.
      if (response.status === 401 || response.status === 400 || response.status === 403) {
        handleSessionExpired(true)
        return REFRESH_ENDED
      }
      return markUnavailable()
    } catch (error) {
      console.error('Token refresh request error:', error)
      return markUnavailable()
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

/** True when a new access token was obtained. */
export const refreshAccessToken = async () => (await refreshSession()) === REFRESH_OK

/**
 * Authentication Manager
 */
export const authManager = {
  isAuthenticated: () => secureTokenManager.hasValidToken('access_token'),

  getAccessToken: () => secureTokenManager.getToken('access_token'),

  getRawAccessToken: () => secureTokenManager.getRawToken('access_token'),

  /**
   * The refresh token is in an HttpOnly cookie and cannot be read. Kept for
   * callers written before that; always null.
   */
  getRefreshToken: () => null,

  hasSessionHint: () => hasSessionHint(),

  /** Store tokens from a login response. The refresh token (if the server still
   * echoes it) is ignored: the cookie carries it. */
  setAuthTokens: (accessToken) => secureTokenManager.setToken('access_token', accessToken),

  getUserData: () => {
    if (!isBrowser) return null
    return safely(() => {
      const userData = localStorage.getItem('user_data')
      return userData ? JSON.parse(userData) : null
    })
  },

  getUserField: (field) => {
    if (!isBrowser) return null
    const stored = safely(() => localStorage.getItem(field))
    if (stored) return stored

    // Fallback: extract from token payload
    const payload = authManager.getTokenPayload()
    if (payload && payload[field] !== undefined) {
      return String(payload[field])
    }
    return null
  },

  /**
   * UI hint only; the servers decide every permission themselves.
   *
   * Read from the signed access token issued at login, not from localStorage
   * (where `super_user=true`, `username=admin` or a hand-edited `user_data`
   * used to unlock every menu item and page guard).
   */
  isSuperUser: () => {
    const payload = authManager.getTokenPayload()
    return !!(payload && payload.super_user === true)
  },

  getTokenPayload: (token = null) => {
    const tokenToUse = token || authManager.getAccessToken() || authManager.getRawAccessToken()
    return tokenToUse ? parseJWT(tokenToUse) : null
  },

  logout: (redirectTo = null) => {
    revokeServerSession()
    secureTokenManager.clearAll()
    if (isBrowser) {
      const target = redirectTo ? `/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}` : '/auth/sign-in'
      window.location.href = target
    }
  },

  checkSessionStatus: () => {
    const accessToken = authManager.getAccessToken()
    const rawAccessToken = authManager.getRawAccessToken()
    const userData = authManager.getUserData()

    return {
      isAuthenticated: !!accessToken,
      hasAccessToken: !!rawAccessToken,
      // The refresh token is an HttpOnly cookie; this reports whether a login
      // is believed to exist on this browser.
      hasRefreshToken: hasSessionHint(),
      accessTokenExpired: rawAccessToken ? isTokenExpired(rawAccessToken) : true,
      refreshTokenExpired: !hasSessionHint(),
      hasUserData: !!userData,
    }
  },

  isTokenExpired: (token) => isTokenExpired(token),

  /**
   * True when a usable access token exists or could be obtained from the
   * refresh cookie. False once HRM has refused the cookie (the session is then
   * already ended). While HRM cannot be reached the session is presumed alive
   * if this browser holds one: the next request asks again.
   */
  ensureValidSession: async () => {
    const rawAccessToken = authManager.getRawAccessToken()
    if (rawAccessToken && !isTokenExpired(rawAccessToken)) {
      return true
    }
    const outcome = await refreshSession()
    if (outcome === REFRESH_OK) return true
    if (outcome === REFRESH_UNAVAILABLE && hasSessionHint()) return true
    if (outcome === REFRESH_UNAVAILABLE) handleSessionExpired(true)
    return false
  },

  /**
   * A non-expired access token, refreshing through the cookie when needed.
   * Null when there is none right now: either the session has ended (and been
   * cleared), or HRM could not be reached and the session is kept for later.
   */
  getValidAccessToken: async () => {
    const rawAccessToken = authManager.getRawAccessToken()
    if (rawAccessToken && !isTokenExpired(rawAccessToken)) {
      return rawAccessToken
    }
    const outcome = await refreshSession()
    if (outcome === REFRESH_OK) {
      return authManager.getAccessToken() || authManager.getRawAccessToken()
    }
    if (outcome === REFRESH_UNAVAILABLE && !hasSessionHint()) handleSessionExpired(true)
    return null
  },

  refreshAccessToken: () => refreshAccessToken(),
  refreshSession: () => refreshSession(),
  handleSessionExpired: (redirect = true, options) => handleSessionExpired(redirect, options),
}

/**
 * Proactive token refresh - refresh shortly before the access token expires.
 */
export const proactiveTokenRefresh = async () => {
  const accessToken = authManager.getAccessToken() || authManager.getRawAccessToken()

  if (!accessToken) return false

  const payload = parseJWT(accessToken)
  if (!payload || !payload.exp) return false

  const timeUntilExpiry = payload.exp * 1000 - serverNow()
  const REFRESH_THRESHOLD = 30 * 1000 // 30 seconds

  if (timeUntilExpiry < REFRESH_THRESHOLD && timeUntilExpiry > 0) {
    return await refreshAccessToken()
  }

  return true
}

/**
 * Another tab logged out (the hint was removed): end this tab's session too.
 */
if (isBrowser) {
  window.addEventListener('storage', (event) => {
    if (event.key === SESSION_HINT_KEY && !event.newValue && (memoryAccessToken || readStoredAccessToken())) {
      memoryAccessToken = null
      safely(() => sessionStorage.removeItem(ACCESS_KEY))
      handleSessionExpired(true)
    }
  })
}

/**
 * Authenticated fetch wrapper
 */
export const authenticatedFetch = async (url, options = {}) => {
  if (!isBrowser) throw new Error('authenticatedFetch can only be used in browser')

  const token = await authManager.getValidAccessToken()

  if (!token) {
    throw new Error('No valid authentication token')
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers,
    Authorization: `Bearer ${token}`,
  }

  const resolvedUrl = applyActiveHistoryQueryParams(url, options.method)
  const response = await fetch(resolvedUrl, { ...options, headers, _skipInterceptorRetry: true })

  if (response.status === 401) {
    const refreshed = await refreshAccessToken()

    if (refreshed) {
      const newToken = authManager.getAccessToken() || authManager.getRawAccessToken()
      headers['Authorization'] = `Bearer ${newToken}`
      return fetch(url, { ...options, headers, _skipInterceptorRetry: true })
    }
    throw new Error('Session expired')
  }

  return response
}

/**
 * Origins the access token may be sent to: the two backends, and this app's
 * own `/api/` routes. Anything else (a third-party URL that merely contains
 * "/api/") gets no token.
 */
const originOf = (url) => safely(() => new URL(url, window.location.origin).origin)

export const isTrustedApiUrl = (urlStr) => {
  if (!isBrowser || !urlStr) return false
  const parsed = safely(() => new URL(String(urlStr), window.location.origin))
  if (!parsed) return false
  const backendOrigins = [originOf(BaseURL), originOf(ERP_BASE_URL)].filter(Boolean)
  if (backendOrigins.includes(parsed.origin)) return true
  return parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/')
}

const AUTH_BYPASS_PATHS = [
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/verify-email',
  '/api/auth/resend-verification',
  '/api/auth/password-reset',
  '/api/auth/token/refresh',
  '/api/auth/logout',
]

const isAuthBypassUrl = (urlStr) => {
  const path = safely(() => new URL(String(urlStr), window.location.origin).pathname, '')
  return AUTH_BYPASS_PATHS.some((prefix) => path.startsWith(prefix))
}

/**
 * Global fetch interceptor: attaches a valid Bearer token to requests for our
 * own APIs and retries once on 401 after a refresh.
 */
if (isBrowser && originalFetch) {
  window.fetch = async function (input, init = {}) {
    const rawUrl = typeof input === 'string' ? input : input?.url || String(input || '')
    const method = init?.method || (typeof input !== 'string' ? input?.method : undefined) || 'GET'
    const url = applyActiveHistoryQueryParams(rawUrl, method)
    const nextInput = url !== rawUrl
      ? (typeof input === 'string' ? url : new Request(url, input))
      : input

    if (!isTrustedApiUrl(url) || isAuthBypassUrl(url)) {
      return originalFetch(nextInput, init)
    }

    const { _isRetry, _skipInterceptorRetry, ...options } = init || {}
    const headers = new Headers(options.headers || (typeof nextInput !== 'string' ? nextInput?.headers : undefined) || {})

    const currentAuth = headers.get('Authorization')
    let isAuthInvalidOrMissing =
      !currentAuth || currentAuth === 'Bearer null' || currentAuth === 'Bearer undefined' || currentAuth.trim() === 'Bearer'

    if (!isAuthInvalidOrMissing && currentAuth.startsWith('Bearer ')) {
      if (isTokenExpired(currentAuth.substring(7).trim())) {
        isAuthInvalidOrMissing = true
      }
    }

    if (isAuthInvalidOrMissing) {
      const validToken = await authManager.getValidAccessToken()
      if (validToken) {
        headers.set('Authorization', `Bearer ${validToken}`)
      }
    }

    options.headers = headers

    const response = await originalFetch(nextInput, options)

    // Retry once on 401 with a refreshed token (unless caller already handles 401 retry)
    if (response.status === 401 && !_isRetry && !_skipInterceptorRetry) {
      const refreshed = await refreshAccessToken()
      if (refreshed) {
        const newToken = authManager.getAccessToken() || authManager.getRawAccessToken()
        if (newToken) {
          headers.set('Authorization', `Bearer ${newToken}`)
          options.headers = headers
          return originalFetch(nextInput, options)
        }
      }
    }

    return response
  }
}

// Export for backward compatibility
export const authUtils = authManager
