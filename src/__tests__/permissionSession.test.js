import { beforeEach, describe, expect, it, vi } from 'vitest'

const handleSessionExpired = vi.fn()
vi.mock('@/utils/secureTokenManager', () => ({ handleSessionExpired: (...args) => handleSessionExpired(...args) }))

const fetchWithTimeout = vi.fn()
vi.mock('@/utils/fetchWithTimeout', () => ({ fetchWithTimeout: (...args) => fetchWithTimeout(...args) }))

// jsdom's location cannot be navigated; a plain object records where the app
// tried to go.
const setLocation = (url) => {
  const u = new URL(url)
  delete window.location
  window.location = { href: u.href, origin: u.origin, pathname: u.pathname, search: u.search, protocol: u.protocol }
}

const load = async () => {
  vi.resetModules()
  return import('@/utils/permissionSession')
}

beforeEach(() => {
  handleSessionExpired.mockReset()
  fetchWithTimeout.mockReset()
  setLocation('http://app.test/payroll')
  vi.useRealTimers()
})

const ok = (body) => new Response(JSON.stringify(body), { status: 200 })

describe('fetchPermissionData', () => {
  it('returns the data', async () => {
    const { fetchPermissionData } = await load()
    fetchWithTimeout.mockResolvedValue(ok({ results: [] }))
    await expect(fetchPermissionData('/x')).resolves.toEqual({ results: [] })
    expect(handleSessionExpired).not.toHaveBeenCalled()
  })

  it.each([401, 403, 404, 400])('signs the user out at once on %s', async (status) => {
    const { fetchPermissionData, PERMISSION_LOAD_FAILED_MESSAGE } = await load()
    fetchWithTimeout.mockResolvedValue(new Response('{}', { status }))
    await expect(fetchPermissionData('/x')).rejects.toThrow()
    expect(fetchWithTimeout).toHaveBeenCalledTimes(1)
    expect(handleSessionExpired).toHaveBeenCalledWith(true, { message: PERMISSION_LOAD_FAILED_MESSAGE, revoke: true })
  })

  it('retries a server error, then signs out', async () => {
    vi.useFakeTimers()
    const { fetchPermissionData } = await load()
    fetchWithTimeout.mockResolvedValue(new Response('{}', { status: 502 }))
    const pending = fetchPermissionData('/x').catch((e) => e)
    await vi.runAllTimersAsync()
    expect(await pending).toBeInstanceOf(Error)
    expect(fetchWithTimeout).toHaveBeenCalledTimes(3)
    expect(handleSessionExpired).toHaveBeenCalledTimes(1)
  })

  it('keeps the session when a reload gets no answer', async () => {
    vi.useFakeTimers()
    const { fetchPermissionData } = await load()
    fetchWithTimeout.mockResolvedValueOnce(ok({ results: [] }))
    await fetchPermissionData('/x')

    fetchWithTimeout.mockRejectedValue(new TypeError('Failed to fetch'))
    const pending = fetchPermissionData('/x').catch((e) => e)
    await vi.runAllTimersAsync()
    const error = await pending
    expect(error.transient).toBe(true)
    expect(handleSessionExpired).not.toHaveBeenCalled()
  })

  it('still signs out when a reload is refused', async () => {
    const { fetchPermissionData } = await load()
    fetchWithTimeout.mockResolvedValueOnce(ok({ results: [] }))
    await fetchPermissionData('/x')

    fetchWithTimeout.mockResolvedValue(new Response('{}', { status: 403 }))
    await expect(fetchPermissionData('/x')).rejects.toThrow()
    expect(handleSessionExpired).toHaveBeenCalledTimes(1)
  })

  it('recovers when a retry succeeds', async () => {
    vi.useFakeTimers()
    const { fetchPermissionData } = await load()
    fetchWithTimeout.mockRejectedValueOnce(new TypeError('network')).mockResolvedValueOnce(ok({ a: 1 }))
    const pending = fetchPermissionData('/x')
    await vi.runAllTimersAsync()
    await expect(pending).resolves.toEqual({ a: 1 })
    expect(handleSessionExpired).not.toHaveBeenCalled()
  })

  it('does not sign out on the auth pages', async () => {
    setLocation('http://app.test/auth/change-password')
    const { fetchPermissionData } = await load()
    fetchWithTimeout.mockResolvedValue(new Response('{}', { status: 403 }))
    await expect(fetchPermissionData('/x')).rejects.toThrow()
    expect(handleSessionExpired).not.toHaveBeenCalled()
  })

  it('signs out once however many loads fail', async () => {
    const { fetchPermissionData } = await load()
    fetchWithTimeout.mockResolvedValue(new Response('{}', { status: 401 }))
    await Promise.allSettled([fetchPermissionData('/a'), fetchPermissionData('/b')])
    expect(handleSessionExpired).toHaveBeenCalledTimes(1)
  })
})

describe('checkPermissionVersion', () => {
  it('notifies only when the version moves', async () => {
    const { checkPermissionVersion, subscribePermissionChanges } = await load()
    const listener = vi.fn()
    subscribePermissionChanges(listener)

    fetchWithTimeout.mockResolvedValueOnce(ok({ version: 7 }))
    await checkPermissionVersion()
    expect(listener).not.toHaveBeenCalled()

    fetchWithTimeout.mockResolvedValueOnce(ok({ version: 7 }))
    await checkPermissionVersion()
    expect(listener).not.toHaveBeenCalled()

    fetchWithTimeout.mockResolvedValueOnce(ok({ version: 8 }))
    await checkPermissionVersion()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('ignores a failed poll', async () => {
    const { checkPermissionVersion, subscribePermissionChanges } = await load()
    const listener = vi.fn()
    subscribePermissionChanges(listener)
    fetchWithTimeout.mockRejectedValue(new TypeError('down'))
    await checkPermissionVersion()
    expect(listener).not.toHaveBeenCalled()
    expect(handleSessionExpired).not.toHaveBeenCalled()
  })
})

describe('applyPermissionVersion (WebSocket push)', () => {
  it('takes the first value as the baseline and notifies on a change', async () => {
    const { applyPermissionVersion, subscribePermissionChanges } = await load()
    const listener = vi.fn()
    subscribePermissionChanges(listener)

    applyPermissionVersion(3)
    applyPermissionVersion(3)
    applyPermissionVersion(null)
    expect(listener).not.toHaveBeenCalled()

    applyPermissionVersion(4)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('shares its baseline with the poll', async () => {
    const { applyPermissionVersion, checkPermissionVersion, subscribePermissionChanges } = await load()
    const listener = vi.fn()
    subscribePermissionChanges(listener)

    applyPermissionVersion(5)
    fetchWithTimeout.mockResolvedValueOnce(ok({ version: 5 }))
    await checkPermissionVersion()
    expect(listener).not.toHaveBeenCalled()
  })
})
