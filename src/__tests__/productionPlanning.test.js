import { describe, expect, it } from 'vitest'
import {
  absorptionTone, filterMrpLines, requisitionableLines, trueUpTotals,
} from '@/components/production/productionHelpers'
import { MENU_ITEMS } from '@/assets/data/menu-items'
import { findMenuItem } from '@/helpers/Menu'

// Mirrors tests/production_management/test_overhead_true_up.py and test_mrp.py in the ERP.
describe('overhead true-up helpers', () => {
  it('reads a positive gap as under-absorbed', () => {
    expect(absorptionTone(60).label).toBe('Under-absorbed')
    expect(absorptionTone(-10).label).toBe('Over-absorbed')
    expect(absorptionTone('0.001').label).toBe('Fully absorbed')
  })

  it('totals the lines the way the ERP does', () => {
    const lines = [
      { actual_amount: '260', absorbed_amount: '200', variance: '60' },
      { actual_amount: '40', absorbed_amount: '50', variance: '-10' },
      { actual_amount: '30', absorbed_amount: '30', variance: '0' },
    ]
    expect(trueUpTotals(lines)).toEqual({ actual: 330, absorbed: 280, variance: 50 })
    expect(trueUpTotals()).toEqual({ actual: 0, absorbed: 0, variance: 0 })
  })
})

describe('MRP helpers', () => {
  const lines = [
    { id: 1, action: 'PRODUCE', is_actioned: false },
    { id: 2, action: 'PURCHASE', is_actioned: false },
    { id: 3, action: 'PURCHASE', is_actioned: true },
    { id: 4, action: 'NONE', is_actioned: false },
  ]

  it('offers only open purchase lines for a requisition', () => {
    expect(requisitionableLines(lines).map((l) => l.id)).toEqual([2])
  })

  it('filters by chip', () => {
    expect(filterMrpLines(lines).length).toBe(4)
    expect(filterMrpLines(lines, 'OPEN').map((l) => l.id)).toEqual([1, 2])
    expect(filterMrpLines(lines, 'PURCHASE').map((l) => l.id)).toEqual([2, 3])
    expect(filterMrpLines(lines, 'NONE').map((l) => l.id)).toEqual([4])
  })

  it('has menu entries keyed by their ERP features', () => {
    expect(findMenuItem(MENU_ITEMS, 'production-overhead')?.url).toBe('/production-management/overhead-true-up')
    expect(findMenuItem(MENU_ITEMS, 'production-mrp')?.url).toBe('/production-management/mrp')
  })
})
