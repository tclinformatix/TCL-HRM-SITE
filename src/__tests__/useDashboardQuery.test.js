import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const fetchMock = vi.fn()
vi.mock('@/utils/secureTokenManager', () => ({ authenticatedFetch: (...args) => fetchMock(...args) }))

let useDashboardQuery
let roots = []

const ok = () => Promise.resolve(new Response(JSON.stringify({ data: { n: 1 } }), { status: 200 }))

/** Mount one component per reader spec; each calls the hook once. */
const mount = async (readers) => {
  const Reader = (props) => {
    useDashboardQuery(props)
    return null
  }
  const App = () => createElement('div', null, readers.map((props, i) => createElement(Reader, { key: i, ...props })))
  const root = createRoot(document.createElement('div'))
  roots.push(root)
  await act(async () => root.render(createElement(App)))
}

const flush = () => act(async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
})

const callsTo = (endpoint) => fetchMock.mock.calls.filter(([url]) => String(url).includes(endpoint)).length

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(0.5) // jitter factor 1.0
  fetchMock.mockReset()
  fetchMock.mockImplementation(ok)
  ;({ useDashboardQuery } = await import('@/hooks/useDashboardQuery'))
})

afterEach(async () => {
  await act(async () => roots.forEach((root) => root.unmount()))
  roots = []
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useDashboardQuery traffic shaping', () => {
  it('polls a shared key once per period, however many readers it has', async () => {
    await mount([{ endpoint: '/api/a/', refreshSeconds: 300 }])
    await flush()
    // A second panel reading the same key mounts later (another band, a tab).
    await act(() => vi.advanceTimersByTimeAsync(10_000))
    await mount([
      { endpoint: '/api/a/', refreshSeconds: 300 },
      { endpoint: '/api/a/', refreshSeconds: 300 },
    ])
    await flush()
    expect(callsTo('/api/a/')).toBe(1) // the first mount's fetch; still fresh

    await act(() => vi.advanceTimersByTimeAsync(310_000))
    await flush()
    expect(callsTo('/api/a/')).toBe(2)
  })

  it('never polls faster than the floor', async () => {
    await mount([{ endpoint: '/api/fast/', refreshSeconds: 10 }])
    await flush()
    await act(() => vi.advanceTimersByTimeAsync(119_000))
    await flush()
    expect(callsTo('/api/fast/')).toBe(1)
    await act(() => vi.advanceTimersByTimeAsync(2_000))
    await flush()
    expect(callsTo('/api/fast/')).toBe(2)
  })

  it('keeps at most four requests in flight', async () => {
    let inFlight = 0
    let peak = 0
    const pending = []
    fetchMock.mockImplementation(() => {
      inFlight += 1
      peak = Math.max(peak, inFlight)
      return new Promise((resolve) => pending.push(() => {
        inFlight -= 1
        resolve(new Response('{"data":1}', { status: 200 }))
      }))
    })

    await mount(Array.from({ length: 10 }, (_, i) => ({ endpoint: `/api/w${i}/` })))
    await flush()
    expect(fetchMock).toHaveBeenCalledTimes(4)

    while (pending.length) {
      await act(async () => pending.shift()())
      await flush()
    }
    expect(fetchMock).toHaveBeenCalledTimes(10)
    expect(peak).toBe(4)
  })

  it('refetches only stale keys when the tab regains focus', async () => {
    await mount([
      { endpoint: '/api/focus/', refreshOnFocus: true },
      { endpoint: '/api/focus/', refreshOnFocus: true },
      { endpoint: '/api/nofocus/' },
    ])
    await flush()

    // Still fresh: nothing.
    await act(async () => window.dispatchEvent(new Event('focus')))
    await flush()
    expect(callsTo('/api/focus/')).toBe(1)

    vi.setSystemTime(Date.now() + 60_000)
    await act(async () => {
      window.dispatchEvent(new Event('focus'))
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await flush()
    expect(callsTo('/api/focus/')).toBe(2) // two readers, two events: one request
    expect(callsTo('/api/nofocus/')).toBe(1)
  })
})
