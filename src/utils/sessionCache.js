/**
 * Everything the browser remembers about the signed-in user, and one place to forget it.
 *
 * Permission answers, the menu map and user identity keys used to outlive the
 * session they belonged to: signing in as someone else without logging out
 * kept the previous user's `super_user` / `employee_id` in localStorage (a
 * regular user could inherit a superuser's menu), and in-memory permission
 * caches were never dropped at all. `clearAllUserCaches()` runs on sign-in
 * (before the new user is written), on logout and when a session expires.
 *
 * Modules that keep an in-memory cache register a clearer here instead of
 * being imported, so this file has no dependencies on them.
 */

const isBrowser = typeof window !== 'undefined'

/** localStorage keys that describe the signed-in user. */
export const USER_LOCAL_KEYS = [
  'employee_id',
  'company_id',
  'user_id',
  'username',
  'super_user',
  'user_data',
  'user',
  'pending_user_id',
  'reset_user_id',
  'reset_identifier',
  'access_token',
  'refresh_token',
  'tcl_recent_page_searches',
  // Which FCM token was sent to HRM for this login (src/utils/webPush.js).
  'fcm_web_registration',
  // Which Nexora AI thread this person was in. Forgetting it on sign-in is
  // what makes the panel open on a new chat, and stops the next person on
  // this browser being handed the previous one's thread id.
  'nexora_ai_last_conversation',
  // Left behind by the old token storage (XOR "encryption" + localStorage backups).
  'sec_stable_fp',
  '_backup_sec_access_token',
  '_backup_sec_access_token_time',
  '_backup_sec_refresh_token',
  '_backup_sec_refresh_token_time',
]

/** sessionStorage keys that describe the signed-in user or where they were. */
export const USER_SESSION_KEYS = [
  'sec_access_token',
  'sec_access_token_time',
  'sec_refresh_token',
  'sec_refresh_token_time',
  'activeMenuItems',
  'nav_history_stack',
  'menu_permissions_cache',
]

/** sessionStorage key prefixes owned by per-user page state (e.g. payroll preselects). */
const USER_SESSION_PREFIXES = ['payroll-disbursement:preselect:']

const clearers = new Set()

/**
 * Register a function that drops an in-memory cache. Returns an unregister function.
 */
export const registerCacheClearer = (fn) => {
  clearers.add(fn)
  return () => clearers.delete(fn)
}

const safely = (fn) => {
  try {
    fn()
  } catch (e) {
    // Storage can be unavailable (private mode, quota); nothing more to do.
  }
}

export const clearAllUserCaches = () => {
  clearers.forEach((fn) => safely(fn))
  if (!isBrowser) return

  safely(() => USER_LOCAL_KEYS.forEach((key) => localStorage.removeItem(key)))
  safely(() => USER_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key)))
  safely(() => {
    Object.keys(sessionStorage)
      .filter((key) => USER_SESSION_PREFIXES.some((prefix) => key.startsWith(prefix)))
      .forEach((key) => sessionStorage.removeItem(key))
  })
}
