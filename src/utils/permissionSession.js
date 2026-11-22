/**
 * Loading permissions, and what happens when they cannot be loaded.
 *
 * The app cannot show a correct menu or guard a page without the user's
 * permissions, so a session whose permissions will not load is ended: the user
 * is signed out (server-side too) and told why, instead of being left in an app
 * that shows public items only and denies everything else.
 *
 * Also tracks HRM's global permission version, so every open tab notices an
 * edit to anyone's grants within a minute (or on focus) and reloads its
 * answers, without a page reload.
 */
import BaseURL from '@/components/utils/BaseURL'
import { fetchWithTimeout } from '@/utils/fetchWithTimeout'
import { handleSessionExpired } from '@/utils/secureTokenManager'
import { registerCacheClearer } from '@/utils/sessionCache'

export const PERMISSION_LOAD_FAILED_MESSAGE =
  "Couldn't load your permissions, so you have been signed out. Please sign in again."

// Transient failures (network, 5xx) get these retries before giving up.
const RETRY_DELAYS_MS = [1000, 3000]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export class PermissionLoadError extends Error {
  constructor(status, transient = false) {
    super(`Permissions could not be loaded (${status})`)
    this.status = status
    // No answer (network, timeout, 5xx, 429) rather than a refusal.
    this.transient = transient
  }
}

// Whether this tab has loaded permissions at least once this session.
let loadedOnce = false
registerCacheClearer(() => {
  loadedOnce = false
})

/** Permission hooks do nothing on the sign-in / password pages. */
export const isAuthRoute = () =>
  typeof window !== 'undefined' && window.location.pathname.startsWith('/auth/')

let signingOut = false

/** End the session because permissions are unavailable (once, however many callers fail). */
export const permissionLoadFailed = () => {
  if (signingOut || isAuthRoute()) return
  signingOut = true
  handleSessionExpired(true, { message: PERMISSION_LOAD_FAILED_MESSAGE, revoke: true })
}

/**
 * GET/POST a permission endpoint and return its JSON. The global fetch
 * interceptor has already tried a token refresh on 401 by the time a response
 * gets here.
 *
 * A refusal ends the session, and so does a first load that never gets an
 * answer. A *reload* that gets no answer (the backend restarting mid-session)
 * only throws a transient PermissionLoadError: the tab keeps the answers it
 * already has. It used to sign the user out, and reloads run every time the
 * permission version moves.
 */
export const fetchPermissionData = async (url, init = {}) => {
  let lastStatus = null
  let transient = true
  for (let attempt = 0; ; attempt += 1) {
    transient = true
    try {
      const response = await fetchWithTimeout(url, init)
      if (response.ok) {
        const data = await response.json()
        loadedOnce = true
        return data
      }
      lastStatus = response.status
      transient = response.status >= 500 || response.status === 429
    } catch (e) {
      lastStatus = e?.name === 'TimeoutError' ? 'timeout' : 'network'
    }
    if (!transient || attempt >= RETRY_DELAYS_MS.length) break
    await sleep(RETRY_DELAYS_MS[attempt])
  }
  if (transient && loadedOnce) {
    throw new PermissionLoadError(lastStatus, true)
  }
  permissionLoadFailed()
  throw new PermissionLoadError(lastStatus)
}

// ---------------------------------------------------------------------------
// Permission version
// ---------------------------------------------------------------------------

let knownVersion = null
const listeners = new Set()

/** Called with no arguments whenever HRM's permission version moves. */
export const subscribePermissionChanges = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const notifyPermissionChange = () => {
  listeners.forEach((listener) => {
    try {
      listener()
    } catch (e) {
      // one bad listener must not stop the others
    }
  })
}

/**
 * Ask HRM for the current permission version; notify listeners when it changed.
 * A failed poll is ignored: it is a freshness check, not a permission load.
 */
export const checkPermissionVersion = async () => {
  if (isAuthRoute()) return
  try {
    const response = await fetchWithTimeout(`${BaseURL}/api/service_permission/permission-check/version/`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      timeout: 8000,
    })
    if (!response.ok) return
    const { version } = await response.json()
    applyPermissionVersion(version)
  } catch (e) {
    // ignore
  }
}

/**
 * Record a permission version learnt from the poll or pushed over the
 * notifications WebSocket; notify listeners when it moved. The first value
 * seen is only recorded — it is the baseline, not a change.
 */
export const applyPermissionVersion = (version) => {
  if (version === undefined || version === null) return
  if (knownVersion !== null && version !== knownVersion) {
    knownVersion = version
    notifyPermissionChange()
    return
  }
  knownVersion = version
}

export const resetPermissionVersion = () => {
  knownVersion = null
  signingOut = false
  loadedOnce = false
}
