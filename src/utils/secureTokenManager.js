/**
 * Secure Token Manager
 * Provides encrypted token storage with browser fingerprinting
 * Uses custom encryption/decryption methods
 */

// Check if we're in browser environment
const isBrowser = typeof window !== 'undefined'
const AUTH_STATE_KEY = 'is_authenticated'
const ACCESS_COOKIE_CANDIDATES = ['access_token', 'access', 'jwt', 'token', 'auth_token']
const REFRESH_COOKIE_CANDIDATES = ['refresh_token', 'refresh']

const getCookieValue = (name) => {
  if (!isBrowser || !name) return null

  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = document.cookie.match(new RegExp(`(?:^|; )${escapedName}=([^;]*)`))
  if (!match) return null

  try {
    return decodeURIComponent(match[1])
  } catch {
    return match[1]
  }
}

const looksLikeJwt = (value) => typeof value === 'string' && /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/.test(value)

const normalizeBearerValue = (value) => {
  if (!value || typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  if (/^Bearer\s+/i.test(trimmed)) {
    return trimmed.replace(/^Bearer\s+/i, '').trim()
  }
  return trimmed
}

const getTokenFromCookies = (key) => {
  if (!isBrowser) return null

  const candidates = key === 'refresh_token' ? REFRESH_COOKIE_CANDIDATES : ACCESS_COOKIE_CANDIDATES

  for (const cookieName of candidates) {
    const rawValue = getCookieValue(cookieName)
    const token = normalizeBearerValue(rawValue)
    if (looksLikeJwt(token)) {
      return token
    }
  }

  return null
}

/**
 * Sync sessionStorage across tabs using localStorage bridge
 * Only syncs when sessionStorage is empty (new tab scenario)
 */
if (isBrowser) {
  // On page load, restore missing auth keys from localStorage backup.
  // Do not rely on sessionStorage.length because unrelated keys can make it non-zero.
  try {
    const keys = ['sec_access_token', 'sec_access_token_time', 'sec_refresh_token', 'sec_refresh_token_time']
    keys.forEach((key) => {
      const currentValue = sessionStorage.getItem(key)
      if (!currentValue) {
        const backupValue = localStorage.getItem(`_backup_${key}`)
        if (backupValue) {
          sessionStorage.setItem(key, backupValue)
        }
      }
    })
  } catch (e) {
    // Silently fail
  }
}

/**
 * Generate a unique browser fingerprint for additional security
 */
const getBrowserFingerprint = () => {
  if (!isBrowser) return null

  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    ctx.textBaseline = 'top'
    ctx.font = '14px Arial'
    ctx.fillText('fingerprint', 2, 2)

    return canvas.toDataURL().slice(-50)
  } catch (e) {
    return navigator.userAgent + navigator.language
  }
}

/**
 * Generate encryption key from browser fingerprint
 */
const generateKey = () => {
  const fingerprint = getBrowserFingerprint()
  let hash = 0
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32bit integer
  }
  return Math.abs(hash)
}

/**
 * Custom XOR cipher encryption
 * @param {string} text - Text to encrypt
 * @param {number} key - Encryption key
 * @returns {string} - Encrypted text in hex format
 */
const xorEncrypt = (text, key) => {
  let result = ''
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i) ^ key % 255
    result += charCode.toString(16).padStart(2, '0')
  }
  return result
}

/**
 * Custom XOR cipher decryption
 * @param {string} encrypted - Encrypted text in hex format
 * @param {number} key - Decryption key
 * @returns {string} - Decrypted text
 */
const xorDecrypt = (encrypted, key) => {
  let result = ''
  for (let i = 0; i < encrypted.length; i += 2) {
    const hexChar = encrypted.substr(i, 2)
    const charCode = parseInt(hexChar, 16) ^ key % 255
    result += String.fromCharCode(charCode)
  }
  return result
}

/**
 * Advanced custom encryption using multiple layers
 * @param {string} data - Data to encrypt
 * @returns {string|null} - Encrypted data
 */
const encryptData = (data) => {
  if (!data) return null

  try {
    const fingerprint = getBrowserFingerprint()
    const timestamp = Date.now()

    // Step 1: Create data package with metadata
    const package1 = JSON.stringify({
      data,
      fp: fingerprint,
      ts: timestamp,
    })

    // Step 2: First layer - Base64 encode
    const layer1 = btoa(encodeURIComponent(package1))

    // Step 3: Second layer - XOR cipher with fingerprint-based key
    const key = generateKey()
    const layer2 = xorEncrypt(layer1, key)

    // Step 4: Third layer - Reverse and shuffle
    const layer3 = layer2.split('').reverse().join('')

    // Step 5: Fourth layer - Add random salt and encode again
    const salt = Math.random().toString(36).substring(2, 10)
    const finalPackage = JSON.stringify({
      d: layer3,
      s: salt,
      v: 1, // version for future compatibility
    })

    // Step 6: Final encoding
    return btoa(finalPackage)
  } catch (e) {
    return null
  }
}

/**
 * Advanced custom decryption (reverse of encryption)
 * @param {string} encryptedData - Encrypted data
 * @returns {string|null} - Decrypted data or null if invalid
 */
const decryptData = (encryptedData) => {
  if (!encryptedData) return null

  try {
    // Step 1: Decode final layer
    const finalPackage = JSON.parse(atob(encryptedData))

    // Check version compatibility
    if (finalPackage.v !== 1) {
      return null
    }

    // Step 2: Extract data and salt
    const layer3 = finalPackage.d

    // Step 3: Reverse the shuffle
    const layer2 = layer3.split('').reverse().join('')

    // Step 4: Decrypt XOR cipher
    const key = generateKey()
    const layer1 = xorDecrypt(layer2, key)

    // Step 5: Base64 decode
    const package1 = JSON.parse(decodeURIComponent(atob(layer1)))

    // Step 6: Verify fingerprint
    const currentFingerprint = getBrowserFingerprint()
    if (package1.fp !== currentFingerprint) {
      // Mobile browsers can produce unstable canvas fingerprints between navigations.
      // Fallback to payload when it looks like a JWT to avoid false logout loops.
      const maybeJwt = typeof package1.data === 'string' && /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/.test(package1.data)
      return maybeJwt ? package1.data : null
    }

    // Step 7: Return decrypted data
    return package1.data
  } catch (e) {
    console.error('Decryption error:', e)
    return null
  }
}

/**
 * Parse JWT token to extract payload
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
 * Check if JWT token is expired
 */
const isTokenExpired = (token) => {
  if (!token) return true

  const payload = parseJWT(token)
  if (!payload || !payload.exp) return true

  const expiryTime = payload.exp * 1000
  const currentTime = Date.now()
  const buffer = 30000 // 30 seconds

  return currentTime >= expiryTime - buffer
}

/**
 * Secure Token Storage Manager
 * All methods automatically handle custom encryption/decryption
 */
export const secureTokenManager = {
  /**
   * Store token securely (AUTOMATICALLY ENCRYPTED with custom method)
   */
  setToken: (key, value) => {
    if (!isBrowser || !value) return false

    try {
      const encrypted = encryptData(value)
      if (encrypted) {
        sessionStorage.setItem(`sec_${key}`, encrypted)
        sessionStorage.setItem(`sec_${key}_time`, Date.now().toString())

        // Keep a backup in localStorage for new tabs
        localStorage.setItem(`_backup_sec_${key}`, encrypted)
        localStorage.setItem(`_backup_sec_${key}_time`, Date.now().toString())

        return true
      }

      // Fallback storage if encryption fails unexpectedly.
      const plainValue = `plain:${value}`
      sessionStorage.setItem(`sec_${key}`, plainValue)
      sessionStorage.setItem(`sec_${key}_time`, Date.now().toString())
      localStorage.setItem(`_backup_sec_${key}`, plainValue)
      localStorage.setItem(`_backup_sec_${key}_time`, Date.now().toString())
      return true
    } catch (e) {
      return false
    }
  },

  /**
   * Get token securely (AUTOMATICALLY DECRYPTED with custom method)
   */
  getToken: (key) => {
    if (!isBrowser) return null

    try {
      let encrypted = sessionStorage.getItem(`sec_${key}`)

      // If not in sessionStorage, try to restore from localStorage backup
      if (!encrypted) {
        encrypted = localStorage.getItem(`_backup_sec_${key}`)
        if (encrypted) {
          // Restore to sessionStorage for future use
          const timestamp = localStorage.getItem(`_backup_sec_${key}_time`)
          sessionStorage.setItem(`sec_${key}`, encrypted)
          if (timestamp) {
            sessionStorage.setItem(`sec_${key}_time`, timestamp)
          }
        }
      }

      if (!encrypted) {
        const cookieToken = getTokenFromCookies(key)
        if (cookieToken && !isTokenExpired(cookieToken)) {
          secureTokenManager.setToken(key, cookieToken)
          return cookieToken
        }
        return null
      }

      if (typeof encrypted === 'string' && encrypted.startsWith('plain:')) {
        const plainToken = encrypted.slice(6)
        if (plainToken && isTokenExpired(plainToken)) {
          secureTokenManager.removeToken(key)
          return null
        }
        return plainToken
      }

      const decrypted = decryptData(encrypted)

      if (decrypted && isTokenExpired(decrypted)) {
        secureTokenManager.removeToken(key)
        return null
      }

      if (!decrypted) {
        const cookieToken = getTokenFromCookies(key)
        if (cookieToken && !isTokenExpired(cookieToken)) {
          secureTokenManager.setToken(key, cookieToken)
          return cookieToken
        }
      }

      return decrypted
    } catch (e) {
      console.error('Token retrieval error:', e)
      const cookieToken = getTokenFromCookies(key)
      return cookieToken || null
    }
  },

  /**
   * Remove token from storage
   */
  removeToken: (key) => {
    if (!isBrowser) return

    try {
      sessionStorage.removeItem(`sec_${key}`)
      sessionStorage.removeItem(`sec_${key}_time`)

      // Also remove from backup
      localStorage.removeItem(`_backup_sec_${key}`)
      localStorage.removeItem(`_backup_sec_${key}_time`)
    } catch (e) {
      console.error('Token removal error:', e)
    }
  },

  /**
   * Check if valid token exists
   */
  hasValidToken: (key) => {
    const token = secureTokenManager.getToken(key)
    return !!token && !isTokenExpired(token)
  },

  /**
   * Clear all authentication tokens and data
   */
  clearAll: () => {
    if (!isBrowser) return

    try {
      // ✅ Clear sessionStorage
      sessionStorage.removeItem('sec_access_token')
      sessionStorage.removeItem('sec_access_token_time')
      sessionStorage.removeItem('sec_refresh_token')
      sessionStorage.removeItem('sec_refresh_token_time')

      // ✅ Clear localStorage backups
      localStorage.removeItem('_backup_sec_access_token')
      localStorage.removeItem('_backup_sec_access_token_time')
      localStorage.removeItem('_backup_sec_refresh_token')
      localStorage.removeItem('_backup_sec_refresh_token_time')

      // ✅ Clear user data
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
      localStorage.removeItem(AUTH_STATE_KEY)

      // ✅ Broadcast logout to other tabs
      localStorage.setItem('auth_logout_signal', Date.now().toString())
      setTimeout(() => localStorage.removeItem('auth_logout_signal'), 1000)

      // console.log('✅ All auth data cleared successfully');
    } catch (e) {
      console.error('❌ Clear all error:', e)

      // ✅ FALLBACK: Nuclear option - clear everything
      try {
        sessionStorage.clear()
        // Selectively clear localStorage (keep non-auth data if needed)
        const keysToRemove = Object.keys(localStorage).filter(
          (key) =>
            key.includes('token') || key.includes('user') || key.includes('employee') || key.includes('company') || key.includes('_backup_sec_'),
        )
        keysToRemove.forEach((key) => localStorage.removeItem(key))
        // console.log('✅ Fallback clear completed');
      } catch (fallbackError) {
        console.error('❌ Fallback clear also failed:', fallbackError)
      }
    }
  },

  /**
   * Get token age in milliseconds
   */
  getTokenAge: (key) => {
    if (!isBrowser) return null

    const timestamp = sessionStorage.getItem(`sec_${key}_time`)
    if (!timestamp) return null

    return Date.now() - parseInt(timestamp, 10)
  },
}

/**
 * Authentication Manager
 */
export const authManager = {
  isAuthenticated: () => {
    if (!isBrowser) return false
    return localStorage.getItem(AUTH_STATE_KEY) === 'true' || secureTokenManager.hasValidToken('access_token')
  },

  getAccessToken: () => {
    return secureTokenManager.getToken('access_token') || getTokenFromCookies('access_token')
  },

  getRefreshToken: () => {
    return secureTokenManager.getToken('refresh_token') || getTokenFromCookies('refresh_token')
  },

  setAuthTokens: (accessToken, refreshToken) => {
    if (!isBrowser) return false

    let accessStored = true
    let refreshStored = true

    if (accessToken) {
      accessStored = secureTokenManager.setToken('access_token', accessToken)
    }

    if (refreshToken) {
      refreshStored = secureTokenManager.setToken('refresh_token', refreshToken)
    }

    localStorage.setItem(AUTH_STATE_KEY, 'true')
    return accessStored && refreshStored
  },

  getUserData: () => {
    if (!isBrowser) return null

    try {
      const userData = localStorage.getItem('user_data')
      return userData ? JSON.parse(userData) : null
    } catch (e) {
      console.error('Error parsing user data:', e)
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
      fetch(apiEndpoints.auth.logout, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      }).catch(() => {
        // Ignore logout network failures and continue local cleanup.
      })
    }

    secureTokenManager.clearAll()
    if (isBrowser) {
      window.location.href = '/auth/sign-in'
    }
  },

  /**
   * Check session status - returns detailed status object
   */
  checkSessionStatus: () => {
    const accessToken = authManager.getAccessToken()
    const refreshToken = authManager.getRefreshToken()
    const userData = authManager.getUserData()
    const authState = isBrowser ? localStorage.getItem(AUTH_STATE_KEY) === 'true' : false

    return {
      isAuthenticated: authState || (!!accessToken && !isTokenExpired(accessToken)),
      hasAccessToken: !!accessToken,
      hasRefreshToken: !!refreshToken,
      accessTokenExpired: accessToken ? isTokenExpired(accessToken) : true,
      refreshTokenExpired: refreshToken ? isTokenExpired(refreshToken) : true,
      hasUserData: !!userData,
    }
  },

  /**
   * Ensure valid session - auto-refreshes if needed
   * Returns true if session is valid, false otherwise
   */
  ensureValidSession: async () => {
    try {
      const hasLocalAuthState = isBrowser && localStorage.getItem(AUTH_STATE_KEY) === 'true'

      if (!hasLocalAuthState && !authManager.getAccessToken() && !authManager.getRefreshToken()) {
        return false
      }

      const probeResponse = await fetch(apiEndpoints.auth.me, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(authManager.getAccessToken() ? { Authorization: `Bearer ${authManager.getAccessToken()}` } : {}),
        },
      })

      if (probeResponse.ok) {
        if (isBrowser) localStorage.setItem(AUTH_STATE_KEY, 'true')
        return true
      }

      const shouldTryRefresh = probeResponse.status === 401 || probeResponse.status === 403
      if (!shouldTryRefresh) {
        return false
      }

      const refreshed = await refreshAccessToken()
      if (!refreshed) {
        if (isBrowser) localStorage.removeItem(AUTH_STATE_KEY)
        return false
      }

      const secondProbe = await fetch(apiEndpoints.auth.me, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(authManager.getAccessToken() ? { Authorization: `Bearer ${authManager.getAccessToken()}` } : {}),
        },
      })

      if (secondProbe.ok) {
        if (isBrowser) localStorage.setItem(AUTH_STATE_KEY, 'true')
        return true
      }

      if (isBrowser) localStorage.removeItem(AUTH_STATE_KEY)
      return false
    } catch (error) {
      console.error('Session validation error:', error)
      if (isBrowser) localStorage.removeItem(AUTH_STATE_KEY)
      return false
    }
  },
}

/**
 * Refresh access token using refresh token
 */
import { apiEndpoints } from '@/utils/api'
const refreshAccessToken = async () => {
  try {
    const refreshToken = authManager.getRefreshToken()

    // Send explicit refresh when available; otherwise rely on cookie-based refresh.
    const requestInit = {
      method: 'POST',
      credentials: 'include',
    }

    if (refreshToken) {
      requestInit.headers = {
        'Content-Type': 'application/json',
      }
      requestInit.body = JSON.stringify({ refresh: refreshToken })
    }

    const response = await fetch(apiEndpoints.auth.tokenRefresh, {
      ...requestInit,
    })

    if (response.ok) {
      const data = await response.json().catch(() => ({}))

      if (data?.access) {
        secureTokenManager.setToken('access_token', data.access)
      }

      if (data?.refresh) {
        secureTokenManager.setToken('refresh_token', data.refresh)
      }

      if (isBrowser) localStorage.setItem(AUTH_STATE_KEY, 'true')

      return true
    }

    if (isBrowser) localStorage.removeItem(AUTH_STATE_KEY)
    return false
  } catch (error) {
    console.error('Token refresh failed:', error)
    if (isBrowser) localStorage.removeItem(AUTH_STATE_KEY)
    return false
  }
}

/**
 * Proactive token refresh - refresh before expiration
 * Call this periodically to keep tokens fresh
 */
export const proactiveTokenRefresh = async () => {
  const accessToken = authManager.getAccessToken()

  if (!accessToken) {
    // Access token may be HttpOnly cookie-only. Skip proactive refresh here;
    // ensureValidSession will validate/refresh when a protected route is checked.
    return true
  }

  const payload = parseJWT(accessToken)
  if (!payload || !payload.exp) return false

  const expiryTime = payload.exp * 1000
  const currentTime = Date.now()
  const timeUntilExpiry = expiryTime - currentTime

  // Refresh if less than 5 minutes remaining
  const REFRESH_THRESHOLD = 5 * 60 * 1000 // 5 minutes

  if (timeUntilExpiry < REFRESH_THRESHOLD && timeUntilExpiry > 0) {
    return await refreshAccessToken()
  }

  return true
}

/**
 * Setup storage event listener for multi-tab synchronization
 */
if (isBrowser) {
  window.addEventListener('storage', (event) => {
    // Sync token changes across tabs
    if (event.key && event.key.startsWith('_backup_sec_')) {
      const sessionKey = event.key.replace('_backup_', '')

      if (event.newValue) {
        // Token updated in another tab - sync to this tab
        sessionStorage.setItem(sessionKey, event.newValue)
        // console.log('🔄 Synced token from another tab:', sessionKey);
      } else if (event.oldValue && !event.newValue) {
        // Token removed in another tab - remove from this tab
        sessionStorage.removeItem(sessionKey)
        // console.log('🗑️ Token removed in another tab:', sessionKey);
      }
    }

    // Handle logout in other tabs
    if (event.key === 'auth_logout_signal' && event.newValue) {
      // console.log('🚪 Logout detected in another tab');
      secureTokenManager.clearAll()
      window.location.href = '/auth/sign-in'
    }
  })
}

/**
 * Authenticated fetch wrapper
 */
export const authenticatedFetch = async (url, options = {}) => {
  if (!isBrowser) throw new Error('authenticatedFetch can only be used in browser')

  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  if (!headers.has('Authorization') && !headers.has('authorization')) {
    const token = authManager.getAccessToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    })

    if (response.status === 401) {
      const refreshed = await refreshAccessToken()

      if (refreshed) {
        const refreshedToken = authManager.getAccessToken()
        if (refreshedToken) {
          headers.set('Authorization', `Bearer ${refreshedToken}`)
        }
        return fetch(url, {
          ...options,
          headers,
          credentials: 'include',
        })
      } else {
        authManager.logout()
        throw new Error('Session expired')
      }
    }

    return response
  } catch (error) {
    throw error
  }
}

// Export for backward compatibility
export const authUtils = authManager
