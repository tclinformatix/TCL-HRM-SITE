import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A syntactically valid JWT with the given payload (the signature is not checked client-side).
const jwt = (payload) => {
  const encode = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.sig`
}
const future = () => Math.floor(Date.now() / 1000) + 600
const past = () => Math.floor(Date.now() / 1000) - 600

// jsdom's location cannot be navigated; a plain object records where the app
// tried to go.
const setLocation = (url) => {
  const u = new URL(url)
  delete window.location
  window.location = { href: u.href, origin: u.origin, pathname: u.pathname, search: u.search, protocol: u.protocol }
}

let fetchMock

const load = async () => {
  vi.resetModules()
  fetchMock = vi.fn()
  window.fetch = fetchMock
  return import('@/utils/secureTokenManager')
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  setLocation('http://app.test/dashboards/analytics')
})

afterEach(() => vi.useRealTimers())

describe('token storage', () => {
  it('keeps the access token only; a refresh token is never stored', async () => {
    const { secureTokenManager, authManager } = await load()
    const access = jwt({ exp: future(), user_id: 'u1' })
    authManager.setAuthTokens(access, 'a-refresh-token')

    expect(secureTokenManager.getToken('access_token')).toBe(access)
    expect(authManager.getRefreshToken()).toBeNull()
    const everything = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage })
    expect(everything).not.toContain('a-refresh-token')
    // Only a non-secret hint is kept across tabs.
    expect(localStorage.getItem('auth_session')).toBe('1')
    expect(Object.keys(localStorage).some((k) => k.startsWith('_backup_sec_'))).toBe(false)
  })

  it('ignores attempts to store a refresh token', async () => {
    const { secureTokenManager } = await load()
    expect(secureTokenManager.setToken('refresh_token', 'r')).toBe(false)
    expect(secureTokenManager.getRawToken('refresh_token')).toBeNull()
  })

  it('drops values left by the old encrypted storage', async () => {
    sessionStorage.setItem('sec_access_token', 'eyJkIjoiYWJjIn0=')
    const { secureTokenManager } = await load()
    expect(secureTokenManager.getRawToken('access_token')).toBeNull()
    expect(sessionStorage.getItem('sec_access_token')).toBeNull()
  })

  it('treats an expired access token as absent', async () => {
    const { secureTokenManager } = await load()
    secureTokenManager.setToken('access_token', jwt({ exp: past() }))
    expect(secureTokenManager.getToken('access_token')).toBeNull()
  })

  it('survives a reload of the same tab through sessionStorage', async () => {
    const access = jwt({ exp: future() })
    sessionStorage.setItem('sec_access_token', access)
    const { authManager } = await load()
    expect(authManager.getAccessToken()).toBe(access)
  })
})

describe('isSuperUser', () => {
  it('ignores localStorage flags a user can edit', async () => {
    const { authManager } = await load()
    authManager.setAuthTokens(jwt({ exp: future(), super_user: false }))
    localStorage.setItem('super_user', 'true')
    localStorage.setItem('username', 'admin')
    localStorage.setItem('user_data', JSON.stringify({ is_superuser: true, role: 'admin' }))
    expect(authManager.isSuperUser()).toBe(false)
  })

  it('reads the signed claim', async () => {
    const { authManager } = await load()
    authManager.setAuthTokens(jwt({ exp: future(), super_user: true }))
    expect(authManager.isSuperUser()).toBe(true)
  })

  it('is false without a session', async () => {
    const { authManager } = await load()
    localStorage.setItem('super_user', 'true')
    expect(authManager.isSuperUser()).toBe(false)
  })
})

describe('clearAll', () => {
  it('forgets the previous user entirely', async () => {
    const { secureTokenManager, authManager } = await load()
    authManager.setAuthTokens(jwt({ exp: future() }))
    ;['super_user', 'employee_id', 'user_data', 'username', 'tcl_recent_page_searches', 'sec_stable_fp'].forEach((k) =>
      localStorage.setItem(k, 'x'),
    )
    sessionStorage.setItem('activeMenuItems', '[]')
    sessionStorage.setItem('payroll-disbursement:preselect:9', '[]')

    secureTokenManager.clearAll()

    expect(secureTokenManager.getRawToken('access_token')).toBeNull()
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.getItem('activeMenuItems')).toBeNull()
    expect(sessionStorage.getItem('payroll-disbursement:preselect:9')).toBeNull()
  })
})

describe('refreshAccessToken', () => {
  it('uses the HttpOnly cookie, not a stored token', async () => {
    const { refreshAccessToken, secureTokenManager } = await load()
    localStorage.setItem('auth_session', '1')
    const fresh = jwt({ exp: future() })
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ access: fresh }), { status: 200 }))

    expect(await refreshAccessToken()).toBe(true)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://hrm.test/api/auth/token/refresh/')
    expect(init.credentials).toBe('include')
    expect(init.headers['X-Requested-With']).toBe('XMLHttpRequest')
    expect(init.body).toBe('{}')
    expect(secureTokenManager.getToken('access_token')).toBe(fresh)
  })

  it('ends the session when the server refuses', async () => {
    const { refreshAccessToken } = await load()
    localStorage.setItem('auth_session', '1')
    localStorage.setItem('super_user', 'true')
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }))

    expect(await refreshAccessToken()).toBe(false)
    expect(localStorage.getItem('super_user')).toBeNull()
    expect(String(window.location.href)).toContain('/auth/sign-in?redirectTo=')
  })

  it('shares one request between concurrent callers', async () => {
    const { refreshAccessToken } = await load()
    localStorage.setItem('auth_session', '1')
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ access: jwt({ exp: future() }) }), { status: 200 }))
    await Promise.all([refreshAccessToken(), refreshAccessToken(), refreshAccessToken()])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('fetch interceptor', () => {
  it('sends the token only to our own APIs', async () => {
    const { isTrustedApiUrl } = await load()
    expect(isTrustedApiUrl('http://hrm.test/api/x/')).toBe(true)
    expect(isTrustedApiUrl('http://erp.test/api/y/')).toBe(true)
    expect(isTrustedApiUrl('/api/pdf-preview')).toBe(true)
    expect(isTrustedApiUrl('https://evil.example/api/steal')).toBe(false)
    expect(isTrustedApiUrl('https://maps.googleapis.com/maps/api/js')).toBe(false)
    expect(isTrustedApiUrl('http://hrm.test.evil.example/api/')).toBe(false)
  })

  it('does not attach Authorization to a third-party /api/ URL', async () => {
    const { authManager } = await load()
    authManager.setAuthTokens(jwt({ exp: future() }))
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }))

    await window.fetch('https://evil.example/api/collect', { method: 'POST' })
    const [, init] = fetchMock.mock.calls[0]
    expect(new Headers(init?.headers).get('Authorization')).toBeNull()
  })

  it('attaches the token to backend calls', async () => {
    const { authManager } = await load()
    const access = jwt({ exp: future() })
    authManager.setAuthTokens(access)
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }))

    await window.fetch('http://erp.test/api/accounting/x/')
    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers.get('Authorization')).toBe(`Bearer ${access}`)
  })

  it('retries once with a refreshed token on 401', async () => {
    const { authManager } = await load()
    authManager.setAuthTokens(jwt({ exp: future(), n: 1 }))
    const fresh = jwt({ exp: future(), n: 2 })
    fetchMock
      .mockResolvedValueOnce(new Response('{}', { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ access: fresh }), { status: 200 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }))

    const response = await window.fetch('http://hrm.test/api/employees/')
    expect(response.status).toBe(200)
    expect(fetchMock.mock.calls[2][1].headers.get('Authorization')).toBe(`Bearer ${fresh}`)
  })

  it('authenticatedFetch performs at most one refresh and one retry on persistent 401', async () => {
    const { authManager, authenticatedFetch } = await load()
    authManager.setAuthTokens(jwt({ exp: future(), n: 1 }))
    const fresh = jwt({ exp: future(), n: 2 })

    fetchMock.mockImplementation(async (url) => {
      if (String(url).includes('/api/auth/token/refresh/')) {
        return new Response(JSON.stringify({ access: fresh }), { status: 200 })
      }
      return new Response('{}', { status: 401 })
    })

    const response = await authenticatedFetch('http://erp.test/api/protected/')
    expect(response.status).toBe(401)

    const refreshCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/token/refresh/'))
    const apiCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/api/protected/'))
    expect(refreshCalls).toHaveLength(1)
    expect(apiCalls).toHaveLength(2)
  })
})

describe('refresh outcomes', () => {
  it('keeps the session when HRM cannot be reached', async () => {
    const { authManager } = await load()
    const now = Math.floor(Date.now() / 1000)
    authManager.setAuthTokens(jwt({ iat: now, exp: now + 60 }))
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.now() + 10 * 60 * 1000)
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await authManager.getValidAccessToken()).toBeNull()
    expect(await authManager.ensureValidSession()).toBe(true)
    expect(localStorage.getItem('auth_session')).toBe('1')
    expect(window.location.href).not.toContain('/auth/sign-in')
  })

  it.each([429, 502])('keeps the session on %s', async (status) => {
    const { authManager, refreshSession, REFRESH_UNAVAILABLE } = await load()
    authManager.setAuthTokens(jwt({ exp: past() }))
    fetchMock.mockResolvedValue(new Response('{}', { status }))

    expect(await refreshSession()).toBe(REFRESH_UNAVAILABLE)
    expect(localStorage.getItem('auth_session')).toBe('1')
  })

  it('judges expiry on the server clock', async () => {
    const { authManager, isTokenExpired } = await load()
    // This device runs an hour ahead of the server that issued the token.
    const serverNow = Math.floor(Date.now() / 1000) - 3600
    const access = jwt({ iat: serverNow, exp: serverNow + 1800 })
    authManager.setAuthTokens(access)
    expect(isTokenExpired(access)).toBe(false)
    expect(authManager.getAccessToken()).toBe(access)
  })
})

describe('refresh flood guards', () => {
  it('never asks the server when this browser holds no session', async () => {
    const { refreshSession, REFRESH_ENDED } = await load()
    setLocation('http://app.test/auth/sign-in')
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }))

    expect(await refreshSession()).toBe(REFRESH_ENDED)
    await window.fetch('http://hrm.test/api/branding/')
    // Only the API call itself went out — no refresh before it.
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('http://hrm.test/api/branding/')
  })

  it('stops refreshing once the server has refused the cookie', async () => {
    const { authManager, refreshSession, REFRESH_ENDED } = await load()
    authManager.setAuthTokens(jwt({ exp: past() }))
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }))

    expect(await refreshSession()).toBe(REFRESH_ENDED)
    expect(await refreshSession()).toBe(REFRESH_ENDED)
    await window.fetch('http://hrm.test/api/employees/')
    const refreshCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/token/refresh/'))
    expect(refreshCalls).toHaveLength(1)
  })

  it('backs off after an unanswered refresh, then tries again', async () => {
    const { authManager, refreshSession, REFRESH_OK, REFRESH_UNAVAILABLE } = await load()
    authManager.setAuthTokens(jwt({ exp: past() }))
    vi.useFakeTimers({ toFake: ['Date'] })
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 503 }))

    expect(await refreshSession()).toBe(REFRESH_UNAVAILABLE)
    expect(await refreshSession()).toBe(REFRESH_UNAVAILABLE)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    vi.setSystemTime(Date.now() + 16000)
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ access: jwt({ exp: future() + 3600 }) }), { status: 200 }))
    expect(await refreshSession()).toBe(REFRESH_OK)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('a new sign-in lifts the block', async () => {
    const { authManager, refreshSession, REFRESH_OK, REFRESH_ENDED } = await load()
    expect(await refreshSession()).toBe(REFRESH_ENDED)
    authManager.setAuthTokens(jwt({ exp: future() }))
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ access: jwt({ exp: future() }) }), { status: 200 }))
    expect(await refreshSession()).toBe(REFRESH_OK)
  })
})

describe('handleSessionExpired', () => {
  it('revokes the server session when asked and leaves a notice', async () => {
    const { handleSessionExpired, authManager } = await load()
    authManager.setAuthTokens(jwt({ exp: future() }))
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }))

    handleSessionExpired(true, { message: 'bye', revoke: true })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://hrm.test/api/auth/logout/')
    expect(init.credentials).toBe('include')
    expect(sessionStorage.getItem('auth_notice')).toBe('bye')
    expect(authManager.getRawAccessToken()).toBeNull()
  })
})
