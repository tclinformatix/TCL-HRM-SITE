import BaseURL from '@/components/BaseURL'

const isBrowser = typeof window !== 'undefined'

const AUTH_STATE_KEY = 'is_authenticated'
const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'

const API_BASE_URL = BaseURL
const AUTH_ME_URL = `${API_BASE_URL}/api/auth/get-user-details/`
const AUTH_REFRESH_URL = `${API_BASE_URL}/api/auth/token/refresh/`
const AUTH_LOGOUT_URL = `${API_BASE_URL}/api/auth/logout/`

let refreshPromise = null

const parseJWT = (token) => {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

const isTokenExpired = (token) => {
  if (!token) return true

  const payload = parseJWT(token)
  // If token is opaque/non-JWT or missing exp, do not force-expire it client-side.
  // Let backend decide validity through protected endpoint checks.
  if (!payload || !payload.exp) return false

  const expiryTime = payload.exp * 1000
  const currentTime = Date.now()
  const buffer = 30000

  return currentTime >= expiryTime - buffer
}

const probeSession = async () => {
  if (!isBrowser) return false

  const headers = {}
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)

  if (accessToken && !isTokenExpired(accessToken)) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  try {
    const response = await fetch(AUTH_ME_URL, {
      method: 'GET',
      credentials: 'include',
      headers,
    })

    return response.ok
  } catch {
    return false
  }
}

const refreshAccessToken = async () => {
  if (!isBrowser) return false

  if (refreshPromise) {
    return refreshPromise
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(AUTH_REFRESH_URL, {
        method: 'POST',
        credentials: 'include',
      })

      if (!response.ok) {
        localStorage.removeItem(AUTH_STATE_KEY)
        return false
      }

      const data = await response.json().catch(() => ({}))
      const payload = data?.data ?? data ?? {}

      const accessToken = payload.access_token ?? payload.access ?? null
      const refreshToken = payload.refresh_token ?? payload.refresh ?? null

      if (accessToken) {
        localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
      }

      if (refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
      }

      localStorage.setItem(AUTH_STATE_KEY, 'true')
      return true
    } catch {
      localStorage.removeItem(AUTH_STATE_KEY)
      return false
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

export const secureTokenManager = {
  setToken: (key, value) => {
    // Cookie-first auth: backend is the source of truth for token storage.
    // Keep localStorage as optional backward-compatible fallback only.
    if (!isBrowser) return false

    if (!value) return true

    try {
      localStorage.setItem(key, value)
      return true
    } catch {
      return false
    }
  },

  getToken: (key) => {
    if (!isBrowser) return null

    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },

  removeToken: (key) => {
    if (!isBrowser) return
    localStorage.removeItem(key)
  },

  hasValidToken: (key) => {
    const token = secureTokenManager.getToken(key)
    return !!token && !isTokenExpired(token)
  },

  clearAll: () => {
    if (!isBrowser) return

    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(AUTH_STATE_KEY)

    localStorage.removeItem('employee_id')
    localStorage.removeItem('company_id')
    localStorage.removeItem('user_id')
    localStorage.removeItem('username')
    localStorage.removeItem('super_user')
    localStorage.removeItem('user_data')
    localStorage.removeItem('pending_user_id')
    localStorage.removeItem('reset_user_id')

    localStorage.setItem('auth_logout_signal', Date.now().toString())
    setTimeout(() => localStorage.removeItem('auth_logout_signal'), 1000)
  },

  getTokenAge: () => null,
}

export const authManager = {
  isAuthenticated: () => {
    if (!isBrowser) return false
    return localStorage.getItem(AUTH_STATE_KEY) === 'true' || secureTokenManager.hasValidToken(ACCESS_TOKEN_KEY)
  },

  getAccessToken: () => secureTokenManager.getToken(ACCESS_TOKEN_KEY),

  getRefreshToken: () => secureTokenManager.getToken(REFRESH_TOKEN_KEY),

  setAuthTokens: (accessToken, refreshToken) => {
    if (!isBrowser) return false

    let accessStored = true
    let refreshStored = true

    if (accessToken) {
      accessStored = secureTokenManager.setToken(ACCESS_TOKEN_KEY, accessToken)
    }

    if (refreshToken) {
      refreshStored = secureTokenManager.setToken(REFRESH_TOKEN_KEY, refreshToken)
    }

    // Mark auth state true even if tokens are cookie-only and not present in response body.
    localStorage.setItem(AUTH_STATE_KEY, 'true')
    return accessStored && refreshStored
  },

  getUserData: () => {
    if (!isBrowser) return null

    try {
      const userData = localStorage.getItem('user_data')
      return userData ? JSON.parse(userData) : null
    } catch {
      return null
    }
  },

  getUserField: (field) => {
    if (!isBrowser) return null
    return localStorage.getItem(field)
  },

  isSuperUser: () => {
    if (!isBrowser) return false
    return localStorage.getItem('super_user') === 'true'
  },

  getTokenPayload: (token = null) => {
    const tokenToUse = token || authManager.getAccessToken()
    return parseJWT(tokenToUse)
  },

  logout: () => {
    if (isBrowser) {
      fetch(AUTH_LOGOUT_URL, {
        method: 'POST',
        credentials: 'include',
      }).catch(() => {
        // Best effort logout.
      })
    }

    secureTokenManager.clearAll()

    if (isBrowser) {
      window.location.href = '/auth/sign-in'
    }
  },

  checkSessionStatus: () => {
    const accessToken = authManager.getAccessToken()
    const refreshToken = authManager.getRefreshToken()
    const userData = authManager.getUserData()

    return {
      isAuthenticated: authManager.isAuthenticated(),
      hasAccessToken: !!accessToken,
      hasRefreshToken: !!refreshToken,
      accessTokenExpired: accessToken ? isTokenExpired(accessToken) : true,
      refreshTokenExpired: refreshToken ? isTokenExpired(refreshToken) : true,
      hasUserData: !!userData,
    }
  },

  ensureValidSession: async () => {
    const accessToken = authManager.getAccessToken()

    if (accessToken && !isTokenExpired(accessToken)) {
      localStorage.setItem(AUTH_STATE_KEY, 'true')
      return true
    }

    // Cookie-first: verify session directly first.
    const probed = await probeSession()
    if (probed) {
      localStorage.setItem(AUTH_STATE_KEY, 'true')
      return true
    }

    // If direct probe fails, try refresh using HttpOnly refresh cookie.
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      const secondProbe = await probeSession()
      if (secondProbe) {
        localStorage.setItem(AUTH_STATE_KEY, 'true')
        return true
      }
    }

    localStorage.removeItem(AUTH_STATE_KEY)
    return false
  },
}

export const proactiveTokenRefresh = async () => {
  const accessToken = authManager.getAccessToken()

  if (!accessToken) {
    return true
  }

  const payload = parseJWT(accessToken)
  if (!payload?.exp) return true

  const expiryTime = payload.exp * 1000
  const currentTime = Date.now()
  const timeUntilExpiry = expiryTime - currentTime
  const refreshThreshold = 5 * 60 * 1000

  if (timeUntilExpiry < refreshThreshold) {
    return await refreshAccessToken()
  }

  return true
}

if (isBrowser) {
  window.addEventListener('storage', (event) => {
    if (event.key === 'auth_logout_signal' && event.newValue) {
      secureTokenManager.clearAll()
      window.location.href = '/auth/sign-in'
    }
  })
}

export const authenticatedFetch = async (url, options = {}) => {
  if (!isBrowser) throw new Error('authenticatedFetch can only be used in browser')

  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  if (!headers.has('Authorization') && !headers.has('authorization')) {
    const token = authManager.getAccessToken()
    if (token && !isTokenExpired(token)) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const requestOptions = {
    ...options,
    headers,
    credentials: 'include',
  }

  const response = await fetch(url, requestOptions)

  if (response.status !== 401) {
    return response
  }

  const refreshed = await refreshAccessToken()
  if (!refreshed) {
    throw new Error('Session expired')
  }

  const retryHeaders = new Headers(options.headers || {})
  if (!retryHeaders.has('Content-Type') && !(options.body instanceof FormData)) {
    retryHeaders.set('Content-Type', 'application/json')
  }

  const refreshedToken = authManager.getAccessToken()
  if (refreshedToken && !retryHeaders.has('Authorization') && !retryHeaders.has('authorization')) {
    retryHeaders.set('Authorization', `Bearer ${refreshedToken}`)
  }

  return fetch(url, {
    ...options,
    headers: retryHeaders,
    credentials: 'include',
  })
}

export const authUtils = authManager
