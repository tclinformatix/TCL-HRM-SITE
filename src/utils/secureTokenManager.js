import BaseURL from '@/components/BaseURL'

const isBrowser = typeof window !== 'undefined'

const AUTH_STATE_KEY = 'is_authenticated'

const API_BASE_URL = BaseURL
const AUTH_ME_URL = `${API_BASE_URL}/api/auth/get-user-details/`
const AUTH_REFRESH_URL = `${API_BASE_URL}/api/auth/token/refresh/`
const AUTH_LOGOUT_URL = `${API_BASE_URL}/api/auth/logout/`

let refreshPromise = null

const probeSession = async () => {
  if (!isBrowser) return false

  try {
    const response = await fetch(AUTH_ME_URL, {
      method: 'GET',
      credentials: 'include',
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

      await response.json().catch(() => ({}))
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
    if (!isBrowser) return false
    return value !== undefined
  },

  getToken: (key) => {
    return null
  },

  removeToken: (key) => {
    return
  },

  hasValidToken: (key) => {
    return false
  },

  clearAll: () => {
    if (!isBrowser) return

    localStorage.removeItem(AUTH_STATE_KEY)
    localStorage.removeItem('employee_id')
    localStorage.removeItem('company_id')
    localStorage.removeItem('user_id')
    localStorage.removeItem('username')
    localStorage.removeItem('super_user')
    localStorage.removeItem('user_data')
    localStorage.removeItem('pending_user_id')
    localStorage.removeItem('reset_user_id')
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')

    localStorage.setItem('auth_logout_signal', Date.now().toString())
    setTimeout(() => localStorage.removeItem('auth_logout_signal'), 1000)
  },

  getTokenAge: (key) => null,
}

export const authManager = {
  isAuthenticated: () => {
    if (!isBrowser) return false
    return localStorage.getItem(AUTH_STATE_KEY) === 'true'
  },

  getAccessToken: () => null,

  getRefreshToken: () => null,

  setAuthTokens: (accessToken, refreshToken) => {
    if (!isBrowser) return false

    // Mark auth state true even if tokens are cookie-only and not present in response body.
    localStorage.setItem(AUTH_STATE_KEY, 'true')
    return true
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
    return null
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
    const userData = authManager.getUserData()

    return {
      isAuthenticated: authManager.isAuthenticated(),
      hasAccessToken: false,
      hasRefreshToken: false,
      accessTokenExpired: false,
      refreshTokenExpired: false,
      hasUserData: !!userData,
    }
  },

  ensureValidSession: async () => {
    const probed = await probeSession()
    if (probed) {
      localStorage.setItem(AUTH_STATE_KEY, 'true')
      return true
    }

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

  return fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  })
}

export const authUtils = authManager
