/**
 * Guards for URLs that come from outside the app: query parameters, API data.
 */

const DEFAULT_REDIRECT = '/dashboards/analytics'

/**
 * A post-login destination: an absolute path on this site, nothing else.
 *
 * `redirectTo` came straight from the query string into `window.location.href`,
 * so `/auth/sign-in?redirectTo=javascript:...` ran script as soon as the user
 * signed in, and `https://evil.example` sent them to a look-alike site.
 */
export const safeRedirectPath = (value, fallback = DEFAULT_REDIRECT) => {
  if (typeof value !== 'string') return fallback
  let candidate = value.trim()
  try {
    candidate = decodeURIComponent(candidate)
  } catch (e) {
    return fallback
  }
  // Path on this origin only: "/x" but not "//host", "/\host" or any scheme.
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.startsWith('/\\')) return fallback
  if (/[\u0000-\u001f]/.test(candidate)) return fallback
  if (candidate.startsWith('/auth/')) return fallback
  return candidate
}

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

/**
 * An href built from stored data (a website field, a meeting link, a
 * notification's deep link). React renders `javascript:` URLs as-is, so a stored
 * link could run script when clicked. Relative app paths pass through.
 */
export const safeHref = (value, fallback = '#') => {
  if (typeof value !== 'string' || !value.trim()) return fallback
  const trimmed = value.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  if (typeof window === 'undefined') {
    return /^(https?:|mailto:|tel:)/i.test(trimmed) ? trimmed : fallback
  }
  try {
    const parsed = new URL(trimmed, window.location.origin)
    return SAFE_PROTOCOLS.has(parsed.protocol) ? parsed.href : fallback
  } catch (e) {
    return fallback
  }
}

/**
 * Open a URL in a new tab without giving the new page a handle on this one
 * (`window.opener`), and only for safe protocols.
 */
export const openExternal = (value, target = '_blank') => {
  if (typeof window === 'undefined') return null
  const href = safeHref(value, null)
  if (!href) return null
  return window.open(href, target, 'noopener,noreferrer')
}
