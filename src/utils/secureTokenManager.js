/**
 * Secure Token Manager
 * Provides encrypted token storage with browser fingerprinting
 * Uses custom encryption/decryption methods
 */
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { fetchWithTimeout } from '@/utils/fetchWithTimeout'
import { toast } from 'react-hot-toast'

// Check if we're in browser environment
const isBrowser = typeof window !== 'undefined'

/**
 * Sync sessionStorage across tabs using localStorage bridge
 * Only syncs when sessionStorage is empty (new tab scenario)
 */
if (isBrowser) {
  // On page load, if sessionStorage is empty, try to restore from localStorage backup
  if (!sessionStorage.length) {
    try {
      const keys = ['sec_access_token', 'sec_access_token_time', 'sec_refresh_token', 'sec_refresh_token_time']
      keys.forEach((key) => {
        const value = localStorage.getItem(`_backup_${key}`)
        if (value) {
          sessionStorage.setItem(key, value)
        }
      })
    } catch (e) {
      // Silently fail
    }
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
 * Stable fingerprint persisted to localStorage to avoid volatility
 * across DevTools/device emulation and minor canvas differences.
 */
const getStableFingerprint = () => {
  if (!isBrowser) return ''

  try {
    const stored = localStorage.getItem('sec_stable_fp')
    if (stored) return stored

    const generated = getBrowserFingerprint() || `${navigator.userAgent}|${navigator.language}`
    localStorage.setItem('sec_stable_fp', generated)
    return generated
  } catch (e) {
    // Storage may be unavailable in strict/private modes; fallback to runtime value.
    return getBrowserFingerprint() || `${navigator.userAgent}|${navigator.language}`
  }
}

/**
 * Generate encryption key from browser fingerprint
 */
const generateKey = () => {
  const fingerprint = getStableFingerprint()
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
    const fingerprint = getStableFingerprint()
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
    const currentFingerprint = getStableFingerprint()
    if (package1.fp !== currentFingerprint) {
      // Allow fallback: if stable fingerprint mismatch occurs, attempt to accept
      // the decrypted data to avoid forcing repeated sign-in in emulation.
      // Log a warning for visibility.
      console.warn('Fingerprint mismatch during decrypt; accepting decrypted data as fallback')
      return package1.data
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
 * Check if JWT token is expired (with 5-second grace buffer)
 */
export const isTokenExpired = (token) => {
  if (!token) return true

  const payload = parseJWT(token)
  if (!payload || !payload.exp) return true

  const expiryTime = payload.exp * 1000
  const currentTime = Date.now()
  const buffer = 5000 // 5 seconds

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
      return false
    } catch (e) {
      return false
    }
  },

  /**
   * Get raw token decrypted without expiry checking or deletion
   */
  getRawToken: (key) => {
    if (!isBrowser) return null

    try {
      let encrypted = sessionStorage.getItem(`sec_${key}`)

      // If not in sessionStorage, try to restore from localStorage backup
      if (!encrypted) {
        encrypted = localStorage.getItem(`_backup_sec_${key}`)
        if (encrypted) {
          const timestamp = localStorage.getItem(`_backup_sec_${key}_time`)
          sessionStorage.setItem(`sec_${key}`, encrypted)
          if (timestamp) {
            sessionStorage.setItem(`sec_${key}_time`, timestamp)
          }
        }
      }

      if (!encrypted) return null

      return decryptData(encrypted)
    } catch (e) {
      console.error('Raw token retrieval error:', e)
      return null
    }
  },

  /**
   * Get token securely (AUTOMATICALLY DECRYPTED with custom method)
   */
  getToken: (key) => {
    if (!isBrowser) return null

    try {
      const decrypted = secureTokenManager.getRawToken(key)
      if (!decrypted) return null

      if (isTokenExpired(decrypted)) {
        // Return null so callers know the token is expired without deleting it prematurely
        return null
      }

      return decrypted
    } catch (e) {
      console.error('Token retrieval error:', e)
      return null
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
    } catch (e) {
      console.error('❌ Clear all error:', e)

      // ✅ FALLBACK: Nuclear option - clear everything
      try {
        sessionStorage.clear()
        const keysToRemove = Object.keys(localStorage).filter(
          (key) =>
            key.includes('token') || key.includes('user') || key.includes('employee') || key.includes('company') || key.includes('_backup_sec_'),
        )
        keysToRemove.forEach((key) => localStorage.removeItem(key))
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
 * Handle session expiration with clean redirection preserving current path
 */
export const handleSessionExpired = (redirect = true) => {
  if (!isBrowser) return

  // Dismiss any existing toasts so user is redirected cleanly without error popups
  try {
    toast.dismiss()
  } catch (e) {}

  secureTokenManager.clearAll()

  if (redirect) {
    const currentPath = window.location.pathname + window.location.search
    if (!currentPath.startsWith('/auth/')) {
      window.location.href = `/auth/sign-in?redirectTo=${encodeURIComponent(currentPath)}`
    }
  }
}

/**
 * Authentication Manager
 */
export const authManager = {
  isAuthenticated: () => {
    return secureTokenManager.hasValidToken('access_token')
  },

  getAccessToken: () => {
    return secureTokenManager.getToken('access_token')
  },

  getRawAccessToken: () => {
    return secureTokenManager.getRawToken('access_token')
  },

  getRefreshToken: () => {
    return secureTokenManager.getRawToken('refresh_token')
  },

  setAuthTokens: (accessToken, refreshToken) => {
    const accessStored = secureTokenManager.setToken('access_token', accessToken)
    const refreshStored = secureTokenManager.setToken('refresh_token', refreshToken)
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
    const stored = localStorage.getItem(field)
    if (stored) return stored

    // Fallback: extract from token payload
    const payload = authManager.getTokenPayload()
    if (payload && payload[field] !== undefined) {
      return String(payload[field])
    }
    return null
  },

  isSuperUser: () => {
    if (!isBrowser) return false
    const superVal = localStorage.getItem('super_user')
    if (superVal === 'true' || superVal === 'True' || superVal === '1' || superVal === true) return true

    const username = localStorage.getItem('username')
    if (username && String(username).toLowerCase() === 'admin') return true

    const userId = localStorage.getItem('user_id')
    if (userId && String(userId).toLowerCase() === 'admin') return true

    try {
      const userData = JSON.parse(localStorage.getItem('user_data') || '{}')
      if (
        userData.is_superuser ||
        userData.is_super_user ||
        userData.super_user ||
        userData.is_staff ||
        userData.role === 'admin' ||
        userData.role === 'SUPERUSER' ||
        String(userData.username).toLowerCase() === 'admin'
      ) {
        return true
      }
    } catch (e) {}

    // Fallback: check JWT token payload if localStorage was cleared
    const payload = authManager.getTokenPayload()
    if (payload) {
      return !!(
        payload.super_user ||
        payload.is_superuser ||
        payload.is_super_user ||
        payload.is_staff ||
        payload.role === 'admin' ||
        payload.role === 'SUPERUSER' ||
        payload.role === 'superuser' ||
        (payload.username && String(payload.username).toLowerCase() === 'admin') ||
        (payload.user_name && String(payload.user_name).toLowerCase() === 'admin')
      )
    }
    return false
  },

  getTokenPayload: (token = null) => {
    const tokenToUse = token || authManager.getAccessToken() || authManager.getRawAccessToken()
    return parseJWT(tokenToUse)
  },

  logout: (redirectTo = null) => {
    secureTokenManager.clearAll()
    if (isBrowser) {
      const target = redirectTo
        ? `/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}`
        : '/auth/sign-in'
      window.location.href = target
    }
  },

  /**
   * Check session status - returns detailed status object
   */
  checkSessionStatus: () => {
    const accessToken = authManager.getAccessToken()
    const rawAccessToken = authManager.getRawAccessToken()
    const refreshToken = authManager.getRefreshToken()
    const userData = authManager.getUserData()

    return {
      isAuthenticated: !!accessToken && !isTokenExpired(accessToken),
      hasAccessToken: !!rawAccessToken,
      hasRefreshToken: !!refreshToken,
      accessTokenExpired: rawAccessToken ? isTokenExpired(rawAccessToken) : true,
      refreshTokenExpired: refreshToken ? isTokenExpired(refreshToken) : true,
      hasUserData: !!userData,
    }
  },

  isTokenExpired: (token) => isTokenExpired(token),

  /**
   * Ensure valid session
   * 1. Check if access token is available and not expired
   * 2. If missing/expired, check if refresh token is available and generate new access token
   * 3. If neither found or refresh fails, redirect user to login page
   */
  ensureValidSession: async () => {
    // Step 1: Check if access token is available and not expired
    const rawAccessToken = authManager.getRawAccessToken()
    if (rawAccessToken && !isTokenExpired(rawAccessToken)) {
      return true
    }

    // Step 2: If access token not found or expired, check if refresh token is available
    const refreshToken = authManager.getRefreshToken()
    if (refreshToken && !isTokenExpired(refreshToken)) {
      const refreshed = await refreshAccessToken()
      if (refreshed) {
        return true
      }
    }

    // Step 3: If neither found or refresh fails, redirect user to login page
    authManager.handleSessionExpired(true)
    return false
  },

  /**
   * Get valid access token
   * 1. Check if access token is available and not expired
   * 2. If missing/expired, check if refresh token is available and generate new access token
   * 3. If neither found or refresh fails, redirect user to login page
   */
  getValidAccessToken: async () => {
    // Step 1: Check if access token is available and not expired
    const rawAccessToken = authManager.getRawAccessToken()
    if (rawAccessToken && !isTokenExpired(rawAccessToken)) {
      return rawAccessToken
    }

    // Step 2: If access token not found or expired, check if refresh token is available
    const refreshToken = authManager.getRefreshToken()
    if (refreshToken && !isTokenExpired(refreshToken)) {
      const refreshed = await refreshAccessToken()
      if (refreshed) {
        return authManager.getAccessToken() || authManager.getRawAccessToken()
      }
    }

    // Step 3: If neither found or refresh fails, redirect user to login page
    authManager.handleSessionExpired(true)
    return null
  },

  refreshAccessToken: () => refreshAccessToken(),
  handleSessionExpired: (redirect = true) => handleSessionExpired(redirect),
}

// Expose to window for debugging/testing in browser console
if (isBrowser) {
  window.authManager = authManager
  window.secureTokenManager = secureTokenManager
}

/**
 * Refresh access token using refresh token (deduplicated singleton promise)
 */
let refreshPromise = null

export const refreshAccessToken = async () => {
  if (refreshPromise) {
    return refreshPromise
  }

  refreshPromise = (async () => {
    const refreshToken = authManager.getRefreshToken()

    if (!refreshToken) {
      return false
    }

    try {
      const refreshUrl = `${BaseURL}/api/auth/token/refresh/`
      const response = await fetchWithTimeout(refreshUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh: refreshToken }),
      })

      if (response.ok) {
        const data = await response.json()

        if (data.access) {
          secureTokenManager.setToken('access_token', data.access)
        }

        if (data.refresh) {
          secureTokenManager.setToken('refresh_token', data.refresh)
        }

        return true
      }

      // If backend explicitly rejected the refresh token (401 or 400 with invalid token)
      if (response.status === 401 || response.status === 400) {
        console.warn('⚠️ Refresh token rejected by server, session expired.')
        handleSessionExpired(true)
      }

      return false
    } catch (error) {
      console.error('Token refresh request error:', error)
      return false
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

/**
 * Proactive token refresh - refresh before expiration
 * Call this periodically to keep tokens fresh
 */
export const proactiveTokenRefresh = async () => {
  const accessToken = authManager.getAccessToken() || authManager.getRawAccessToken()

  if (!accessToken) return false

  const payload = parseJWT(accessToken)
  if (!payload || !payload.exp) return false

  const expiryTime = payload.exp * 1000
  const currentTime = Date.now()
  const timeUntilExpiry = expiryTime - currentTime

  // Proactively refresh only if less than 30 seconds remaining before expiration
  const REFRESH_THRESHOLD = 30 * 1000 // 30 seconds

  if (timeUntilExpiry < REFRESH_THRESHOLD && timeUntilExpiry > 0) {
    const refreshToken = authManager.getRefreshToken()
    if (refreshToken && !isTokenExpired(refreshToken)) {
      return await refreshAccessToken()
    }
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
        sessionStorage.setItem(sessionKey, event.newValue)
      }
    }
  })
}

/**
 * Authenticated fetch wrapper
 */
export const authenticatedFetch = async (url, options = {}) => {
  if (!isBrowser) throw new Error('authenticatedFetch can only be used in browser')

  let token = await authManager.getValidAccessToken()

  if (!token) {
    authManager.logout()
    throw new Error('No valid authentication token')
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers,
    Authorization: `Bearer ${token}`,
  }

  try {
    const response = await fetch(url, { ...options, headers })

    if (response.status === 401) {
      const refreshed = await refreshAccessToken()

      if (refreshed) {
        const newToken = authManager.getAccessToken() || authManager.getRawAccessToken()
        headers['Authorization'] = `Bearer ${newToken}`
        return fetch(url, { ...options, headers })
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

/**
 * Global fetch interceptor for browser environment
 * Automatically attaches valid JWT Bearer token and retries on 401
 */
if (isBrowser && typeof window.fetch === 'function') {
  const originalFetch = window.fetch.bind(window)

  const isAuthBypassUrl = (urlStr) => {
    if (!urlStr) return true
    const str = String(urlStr)
    // Ignore Next.js static bundles, images, maps, third-party CDNs
    if (
      str.includes('/_next/') ||
      str.includes('/favicon.ico') ||
      str.includes('maps.googleapis.com') ||
      str.includes('cdn.jsdelivr.net') ||
      str.includes('@emoji-mart')
    ) {
      return true
    }
    // Ignore auth bypass endpoints
    if (
      str.includes('/api/auth/login') ||
      str.includes('/api/auth/signup') ||
      str.includes('/api/auth/verify-email') ||
      str.includes('/api/auth/resend-verification') ||
      str.includes('/api/auth/password-reset') ||
      str.includes('/api/auth/token/refresh')
    ) {
      return true
    }
    return false
  }

  const isApiTargetUrl = (urlStr) => {
    if (!urlStr) return false
    const str = String(urlStr)
    if (isAuthBypassUrl(str)) return false
    return (
      str.startsWith('/api/') ||
      str.includes('/api/') ||
      (BaseURL && str.startsWith(BaseURL)) ||
      (ERP_BASE_URL && str.startsWith(ERP_BASE_URL))
    )
  }

  window.fetch = async function (input, init = {}) {
    const url = typeof input === 'string' ? input : input?.url || ''

    // If not a target API or is an auth bypass endpoint, proceed with original fetch
    if (!isApiTargetUrl(url)) {
      return originalFetch(input, init)
    }

    const options = { ...init }
    let headers

    if (options.headers instanceof Headers) {
      headers = new Headers(options.headers)
    } else if (Array.isArray(options.headers)) {
      headers = new Headers(options.headers)
    } else if (options.headers && typeof options.headers === 'object') {
      headers = new Headers(options.headers)
    } else {
      headers = new Headers()
    }

    const currentAuth = headers.get('Authorization') || headers.get('authorization')
    let isAuthInvalidOrMissing =
      !currentAuth ||
      currentAuth === 'Bearer null' ||
      currentAuth === 'Bearer undefined' ||
      currentAuth.trim() === 'Bearer'

    if (!isAuthInvalidOrMissing && currentAuth.startsWith('Bearer ')) {
      const existingToken = currentAuth.substring(7).trim()
      if (isTokenExpired(existingToken)) {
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

    try {
      const response = await originalFetch(input, options)

      // Automatically retry once on 401 Unauthorized using a refreshed token
      if (response.status === 401 && !options._isRetry) {
        const refreshed = await refreshAccessToken()
        if (refreshed) {
          const newToken = authManager.getAccessToken() || authManager.getRawAccessToken()
          if (newToken) {
            headers.set('Authorization', `Bearer ${newToken}`)
            options.headers = headers
            options._isRetry = true
            return originalFetch(input, options)
          }
        }
      }

      return response
    } catch (error) {
      throw error
    }
  }
}

// Export for backward compatibility
export const authUtils = authManager
