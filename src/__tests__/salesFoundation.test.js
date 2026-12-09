import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/secureTokenManager', () => ({
  secureTokenManager: { getToken: () => 'tok' },
  authenticatedFetch: (url, opts = {}) =>
    fetch(url, {
      ...opts,
      headers: { Authorization: 'Bearer tok', ...(opts.headers || {}) },
    }),
}))

const { buildQuery, erpGet, erpPage, erpPost, erpUrl, fetchCompanies } = await import('@/utils/erpHttp')
const { balanceText, describeTerm, typeLabel } = await import('@/app/(admin)/sales-management/customers/utils/helper')

const respond = (body, { ok = true, status = 200 } = {}) =>
  vi.fn().mockResolvedValue({ ok, status, headers: { get: () => null }, json: () => Promise.resolve(body) })

afterEach(() => { vi.unstubAllGlobals() })

describe('erpHttp', () => {
  it('drops empty params and builds ERP urls', () => {
    expect(buildQuery({ a: 1, b: '', c: null, d: undefined, e: 0 })).toBe('?a=1&e=0')
    expect(buildQuery({})).toBe('')
    expect(erpUrl('sales/x/', { company: 'C1' })).toBe('http://erp.test/api/sales/x/?company=C1')
  })

  it('sends the bearer token and surfaces the backend error message', async () => {
    const fetchMock = respond({ error: 'Credit limit exceeded' }, { ok: false, status: 400 })
    vi.stubGlobal('fetch', fetchMock)
    await expect(erpPost('sales/x/', { a: 1 })).rejects.toMatchObject({ message: 'Credit limit exceeded', status: 400 })
    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers.Authorization).toBe('Bearer tok')
    expect(JSON.parse(init.body)).toEqual({ a: 1 })
  })

  it('flattens the pagination envelope for useServerList', async () => {
    vi.stubGlobal('fetch', respond({
      pagination: { current_page: 2, total_pages: 5, total_count: 42, next_page: 3, previous_page: 1 },
      results: [{ id: 1 }],
    }))
    expect(await erpPage('customer-management/customers/fetch/', { page: 2 })).toEqual({
      results: [{ id: 1 }], current_page: 2, total_pages: 5, count: 42, next: 3, previous: 1,
    })
  })

  it('reads both shapes of the companies lookup', async () => {
    vi.stubGlobal('fetch', respond({ companies: [[{ id: 'A' }]] }))
    expect(await fetchCompanies()).toEqual([{ id: 'A' }])
    vi.stubGlobal('fetch', respond({ companies: [{ id: 'B' }] }))
    expect(await fetchCompanies()).toEqual([{ id: 'B' }])
    vi.stubGlobal('fetch', respond({ data: { x: 1 } }))
    expect(await erpGet('any/')).toEqual({ data: { x: 1 } })
  })
})

describe('customer helpers', () => {
  it('shows credit balances as Cr', () => {
    expect(balanceText(0)).toBe('0.00')
    expect(balanceText('1500')).toBe('1,500.00')
    expect(balanceText(-250)).toBe('250.00 Cr')
  })

  it('describes payment terms', () => {
    expect(describeTerm({ due_days: 0, discount_percent: '0' })).toBe('Due on invoice')
    expect(describeTerm({ due_days: 30, discount_percent: '2.000', discount_days: 10 })).toBe('2/10 net 30')
    expect(describeTerm({ installments: [{ percent: '50.000', due_days: 0 }, { percent: '50.000', due_days: 60 }] }))
      .toBe('50% at 0d, 50% at 60d')
  })

  it('labels customer types', () => {
    expect(typeLabel('INTERCOMPANY')).toBe('Sister concern (inter-company)')
    expect(typeLabel('UNKNOWN')).toBe('UNKNOWN')
  })
})
