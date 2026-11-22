import { describe, expect, it } from 'vitest'
import { computeDocument, computeLine } from '@/utils/salesCalculations'

// The same cases as tests/sales_management/test_pricing.py::DocumentTotalsTests in the ERP.
describe('salesCalculations', () => {
  it('prices a line with a percentage discount and VAT', () => {
    expect(computeLine({ quantity: 10, unit_price: '150', discount_percent: 10, tax_rate: 15 })).toEqual({
      gross: 1500, lineDiscount: 150, headerDiscount: 0, net: 1350, tax: 202.5, total: 1552.5,
    })
    expect(computeLine({ quantity: 3, unit_price: 10, discount_percent: 50, discount_amount: 4 }).lineDiscount).toBe(4)
  })

  it('spreads an order discount over the lines and charges VAT on the rest', () => {
    const doc = computeDocument([
      { quantity: 1, unit_price: 100, tax_rate: 15 },
      { quantity: 2, unit_price: 100, tax_rate: 0 },
    ], 0, 10)
    expect(doc.lines.map((l) => l.headerDiscount)).toEqual([3.33, 6.67])
    expect([doc.net, doc.tax, doc.total, doc.discount]).toEqual([290, 14.5, 304.5, 10])
    expect(computeDocument([{ quantity: 4, unit_price: 25 }], 10).net).toBe(90)
  })

  it('rounds half-up like the backend and flags an oversized discount', () => {
    expect(computeLine({ quantity: 1, unit_price: 1.005 }).gross).toBe(1.01)
    expect(computeDocument([{ quantity: 1, unit_price: 5 }], 0, 6).headerExceedsBase).toBe(true)
    expect(computeDocument([]).total).toBe(0)
    expect(computeLine({ quantity: 'x', unit_price: null }).total).toBe(0)
  })
})
