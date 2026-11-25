import { describe, expect, it } from 'vitest'
import { backflushQuantity, isActiveOrder, outstandingQuantity, varianceTone } from '@/components/production/productionHelpers'
import { MENU_ITEMS } from '@/assets/data/menu-items'
import { findMenuItem } from '@/helpers/Menu'

// Mirrors tests/production_management/test_execution.py and test_costing.py in the ERP.
describe('production execution helpers', () => {
  it('posts only to released or in-progress orders', () => {
    expect(isActiveOrder('RELEASED')).toBe(true)
    expect(isActiveOrder('IN_PROGRESS')).toBe(true)
    expect(isActiveOrder('APPROVED')).toBe(false)
    expect(isActiveOrder('COMPLETED')).toBe(false)
  })

  it('never shows a negative outstanding quantity', () => {
    expect(outstandingQuantity({ required_quantity: '30.6', issued_quantity: '10' })).toBeCloseTo(20.6)
    expect(outstandingQuantity({ required_quantity: '30.6', issued_quantity: '31' })).toBe(0)
    expect(outstandingQuantity(undefined)).toBe(0)
  })

  it('backflushes in proportion to the main output received', () => {
    const sand = { required_quantity: '5', issued_quantity: '0' }
    const order = { quantity: '10', received_quantity: '0' }
    expect(backflushQuantity(sand, order, 4)).toBe(2)
    expect(backflushQuantity({ ...sand, issued_quantity: '2' }, { ...order, received_quantity: '4' }, 6)).toBe(3)
    expect(backflushQuantity({ ...sand, issued_quantity: '5' }, { ...order, received_quantity: '10' }, 0)).toBe(0)
    expect(backflushQuantity(sand, { quantity: '0' }, 4)).toBe(0)
  })

  it('reads a positive variance as adverse', () => {
    expect(varianceTone('24.80').label).toBe('Adverse')
    expect(varianceTone(-7.2).label).toBe('Favourable')
    expect(varianceTone('0.00').label).toBe('On standard')
  })

  it('registers the execution pages in the menu (menu key = permission feature)', () => {
    for (const key of ['production-orders', 'production-execution', 'production-costing']) {
      expect(findMenuItem(MENU_ITEMS, key)?.url).toBe(`/production-management/${key}`)
    }
  })
})
