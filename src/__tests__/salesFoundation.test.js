import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/secureTokenManager', () => ({
  secureTokenManager: { getToken: () => 'tok' },
  authenticatedFetch: (url, opts = {}) =>
    fetch(url, {
      ...opts,
      headers: { Authorization: 'Bearer tok', ...(opts.headers || {}) },
    }),
}))

const { serializeParams } = await import('@/utils/httpClient')
const { erpHttp, normalizeCompanies, normalizePaginatedResponse } = await import('@/core')
const { balanceText, describeTerm, typeLabel } = await import('@/app/(admin)/sales-management/customers/utils/helper')

const respond = (body, { ok = true, status = 200 } = {}) =>
  vi.fn().mockResolvedValue({ ok, status, headers: { get: () => null }, json: () => Promise.resolve(body) })

afterEach(() => { vi.unstubAllGlobals() })

describe('canonical @/core erpHttp & normalizers', () => {
  it('drops empty params in serializeParams', () => {
    expect(serializeParams({ a: 1, b: '', c: null, d: undefined, e: 0 })).toBe('?a=1&e=0')
    expect(serializeParams({})).toBe('')
  })

  it('sends the bearer token and surfaces backend errors through erpHttp.post', async () => {
    const fetchMock = respond({ error: 'Credit limit exceeded' }, { ok: false, status: 400 })
    vi.stubGlobal('fetch', fetchMock)
    await expect(erpHttp.post('/api/sales/x/', { a: 1 })).rejects.toMatchObject({ status: 400 })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toContain('/api/sales/x/')
    expect(init.headers.Authorization).toBe('Bearer tok')
    expect(JSON.parse(init.body)).toEqual({ a: 1 })
  })

  it('normalizes nested ERP pagination envelopes and company lookup shapes', () => {
    expect(normalizePaginatedResponse({
      pagination: { current_page: 2, total_pages: 5, total_count: 42, next_page: 3, previous_page: 1 },
      results: [{ id: 1 }],
    })).toMatchObject({
      results: [{ id: 1 }], currentPage: 2, totalPages: 5, count: 42,
    })
    expect(normalizeCompanies({ companies: [[{ id: 'A' }]] })).toEqual([{ id: 'A' }])
    expect(normalizeCompanies({ companies: [{ id: 'B' }] })).toEqual([{ id: 'B' }])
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
