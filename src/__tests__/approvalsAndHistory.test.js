import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/secureTokenManager', () => ({
  secureTokenManager: {},
  authenticatedFetch: vi.fn(),
}))
vi.mock('@/components/dashboard/workspace/ApprovalCenterPanel', () => ({ default: () => null }))

const { erpHttp } = await import('@/core')
const { MODULE_GROUP_FILTERS } = await import('@/components/dashboard/workspace/ModuleApprovalsBand')
const sales = await import('@/app/(admin)/sales-management/_shared/salesO2cApi')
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
    vi.restoreAllMocks()
  })

  it.each([
    [() => sales.collectionsO2cApi.getHistory('S1'), '/api/sales/collections/S1/get-history/'],
    [() => sales.collectionsO2cApi.getModelHistory(), '/api/sales/collections/get-model-history/'],
    [() => sales.withholdingCertificateCrudApi.getHistory('C1'), '/api/sales/withholding-certificates/C1/get-history/'],
    [() => sales.writeOffCrudApi.getModelHistory(), '/api/sales/write-offs/get-model-history/'],
    [() => sales.receivablesO2cApi.getHistory('L1'), '/api/sales/receivables/dunning/L1/get-history/'],
    [() => sales.receivablesO2cApi.getModelHistory(), '/api/sales/receivables/get-model-history/'],
    [() => sales.revenueO2cApi.getHistory('R1'), '/api/sales/revenue/runs/R1/get-history/'],
    [() => sales.revenueO2cApi.getModelHistory(), '/api/sales/revenue/get-model-history/'],
  ])('sales %#: calls erpHttp.get %s', (call, path) => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({})
    call()
    expect(spy.mock.calls[0][0]).toBe(path)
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
