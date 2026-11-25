import { describe, expect, it } from 'vitest'
import { expandableIds, grossQuantity, mainCostShare, rateTotal, visibleTreeRows } from '@/components/production/productionHelpers'
import { MENU_ITEMS } from '@/assets/data/menu-items'
import { findMenuItem } from '@/helpers/Menu'

// Mirrors tests/production_management/test_bom.py in the ERP.
describe('production setup helpers', () => {
  it('adds scrap to the gross requirement', () => {
    expect(grossQuantity('5', '10')).toBeCloseTo(5.5)
    expect(grossQuantity('30', '')).toBe(30)
    expect(grossQuantity('', '10')).toBe(0)
  })

  it('leaves the main product what co-products do not take', () => {
    expect(mainCostShare([])).toBe(100)
    expect(mainCostShare([
      { output_type: 'CO_PRODUCT', cost_share_percent: '20' },
      { output_type: 'BY_PRODUCT', cost_share_percent: '50' },
      { output_type: 'CO_PRODUCT', cost_share_percent: '15.5' },
    ])).toBeCloseTo(64.5)
    expect(mainCostShare([{ output_type: 'CO_PRODUCT', cost_share_percent: '100' }])).toBe(0)
  })

  it('sums a rate', () => {
    expect(rateTotal({ labour_rate: '100', machine_rate: '50', overhead_rate: '30' })).toBe(180)
    expect(rateTotal(null)).toBe(0)
  })

  it('shows tree rows only under expanded parents', () => {
    const rows = [
      { id: 'root.0', parent: null, has_children: false },
      { id: 'root.1', parent: null, has_children: true },
      { id: 'root.1.0', parent: 'root.1', has_children: true },
      { id: 'root.1.0.0', parent: 'root.1.0', has_children: false },
    ]
    expect(visibleTreeRows(rows, new Set()).map((r) => r.id)).toEqual(['root.0', 'root.1'])
    expect(visibleTreeRows(rows, new Set(['root.1'])).map((r) => r.id)).toEqual(['root.0', 'root.1', 'root.1.0'])
    // A collapsed grandparent hides the grandchild even if its own parent is expanded.
    expect(visibleTreeRows(rows, new Set(['root.1.0'])).map((r) => r.id)).toEqual(['root.0', 'root.1'])
    expect(visibleTreeRows(rows, expandableIds(rows))).toHaveLength(4)
    expect(visibleTreeRows()).toEqual([])
  })

  it('registers the production setup pages as menu keys (they are the permission features)', () => {
    ['production-configuration', 'work-centers', 'routings', 'bom'].forEach((key) => {
      expect(findMenuItem(MENU_ITEMS, key)?.url).toBe(`/production-management/${key}`)
    })
  })
})
