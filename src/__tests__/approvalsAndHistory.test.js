import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/erpHttp', () => ({
  erpGet: vi.fn(() => Promise.resolve({})),
  erpPost: vi.fn(() => Promise.resolve({})),
  erpPut: vi.fn(() => Promise.resolve({})),
  erpDelete: vi.fn(() => Promise.resolve({})),
  erpPage: vi.fn(() => Promise.resolve({})),
  erpUrl: vi.fn(),
}))
vi.mock('@/utils/secureTokenManager', () => ({
  secureTokenManager: {},
  authenticatedFetch: vi.fn(),
}))
vi.mock('@/components/dashboard/workspace/ApprovalCenterPanel', () => ({ default: () => null }))

const { erpGet } = await import('@/utils/erpHttp')
const { erpHttp } = await import('@/core')
const { MODULE_GROUP_FILTERS } = await import('@/components/dashboard/workspace/ModuleApprovalsBand')
const sales = await import('@/components/sales/salesApi')
const production = await import('@/components/production/productionApi')

describe('module approval bands (Phase 8b)', () => {
  const groups = [{ module: 'Sales' }, { module: 'Production' }, { module: 'Inventory' }, { module: 'Other' }]

  it('keeps only the tab\'s own module', () => {
    expect(groups.filter(MODULE_GROUP_FILTERS.Sales)).toEqual([{ module: 'Sales' }])
    expect(groups.filter(MODULE_GROUP_FILTERS.Production)).toEqual([{ module: 'Production' }])
  })

  it('has a stable filter identity (the panel memoises on it)', async () => {
    const again = await import('@/components/dashboard/workspace/ModuleApprovalsBand')
    expect(again.MODULE_GROUP_FILTERS.Sales).toBe(MODULE_GROUP_FILTERS.Sales)
  })
})

describe('history endpoints (Phase 8b)', () => {
  beforeEach(() => {
    erpGet.mockClear()
    vi.restoreAllMocks()
  })

  it.each([
    [() => sales.collectionsApi.history('S1'), 'sales/collections/S1/get-history/'],
    [() => sales.collectionsApi.modelHistory(), 'sales/collections/get-model-history/'],
    [() => sales.certificateApi.history('C1'), 'sales/withholding-certificates/C1/get-history/'],
    [() => sales.writeOffApi.modelHistory(), 'sales/write-offs/get-model-history/'],
    [() => sales.receivablesApi.history('L1'), 'sales/receivables/dunning/L1/get-history/'],
    [() => sales.receivablesApi.modelHistory(), 'sales/receivables/get-model-history/'],
    [() => sales.revenueApi.runHistory('R1'), 'sales/revenue/runs/R1/get-history/'],
    [() => sales.revenueApi.modelHistory(), 'sales/revenue/get-model-history/'],
  ])('%#: calls %s', (call, path) => {
    call()
    expect(erpGet).toHaveBeenCalledWith(path)
  })

  it.each([
    [() => production.productionCostingApi.history('O1'), '/api/production/production-costing/O1/get-history/'],
    [() => production.productionCostingApi.modelHistory(), '/api/production/production-costing/get-model-history/'],
    [() => production.mrpApi.history('M1'), '/api/production/production-mrp/M1/get-history/'],
  ])('production %#: calls erpHttp.get %s', (call, path) => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({})
    call()
    expect(spy).toHaveBeenCalledWith(path)
  })
})
