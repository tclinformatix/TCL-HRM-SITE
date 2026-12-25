import { describe, expect, it } from 'vitest'

import {
  amountProblem, bulkTotal, payoutFigures, repeatedRows, rowBelowPaidOut, rowOverCap, rowReady,
  toBulkRows,
} from '../payout'

describe('payoutFigures', () => {
  it('within the cap: what is left, nothing over', () => {
    const f = payoutFigures({ route: 'ADVANCE', amount: '3000', cap: '5000' })
    expect(f).toMatchObject({ due: 5000, payNow: 3000, leftAfter: 2000, over: 0, isOver: false })
  })

  it('above the cap: the excess, nothing left', () => {
    const f = payoutFigures({ route: 'ADVANCE', amount: '6500', cap: 5000 })
    expect(f).toMatchObject({ over: 1500, isOver: true, leftAfter: 0, advancePart: 6500 })
  })

  it('payroll route splits salary and advance above the salary owed', () => {
    const f = payoutFigures({ route: 'PAYROLL', amount: '60000', cap: '48500' })
    expect(f).toMatchObject({ salaryPart: 48500, advancePart: 11500, isOver: true })
  })

  it('an unknown cap is never "over"', () => {
    const f = payoutFigures({ route: 'ADVANCE', amount: '99999', cap: null })
    expect(f).toMatchObject({ due: null, leftAfter: null, isOver: false, over: 0 })
  })

  it('garbage and negatives count as zero', () => {
    expect(payoutFigures({ route: 'ADVANCE', amount: 'abc', cap: '10' }).payNow).toBe(0)
    expect(payoutFigures({ route: 'ADVANCE', amount: '-5', cap: '10' }).payNow).toBe(0)
  })
})

describe('amountProblem', () => {
  const within = payoutFigures({ route: 'ADVANCE', amount: '10', cap: '100' })
  const over = payoutFigures({ route: 'ADVANCE', amount: '200', cap: '100' })

  it('requires an amount above zero with at most two decimals', () => {
    expect(amountProblem({ amount: '', figures: within })).toMatch(/Enter the amount/)
    expect(amountProblem({ amount: '0', figures: within })).toMatch(/above zero/)
    expect(amountProblem({ amount: '1.234', figures: within })).toMatch(/2 decimals/)
    expect(amountProblem({ amount: '10.5', figures: within })).toBeNull()
  })

  it('over the cap needs the confirmation', () => {
    expect(amountProblem({ amount: '200', figures: over, acknowledged: false })).toMatch(/Confirm/)
    expect(amountProblem({ amount: '200', figures: over, acknowledged: true })).toBeNull()
  })
})

describe('bulk helpers', () => {
  const rows = [
    { key: 1, employee: 'E1', pay_period: '5', amount: '1000', acknowledge_over_cap: false },
    { key: 2, employee: '', pay_period: '', amount: '' },
    { key: 3, employee: 'E2', pay_period: '6', amount: '', acknowledge_over_cap: true, remarks: 'x' },
  ]

  it('drops empty lines and blank amounts', () => {
    expect(rows.map(rowReady)).toEqual([true, false, true])
    expect(toBulkRows(rows)).toEqual([
      { employee: 'E1', pay_period: '5', amount: '1000', acknowledge_over_cap: false },
      { employee: 'E2', pay_period: '6', remarks: 'x', acknowledge_over_cap: true },
    ])
  })

  it('totals typed amounts, falling back to the suggestion', () => {
    const previewed = rows.map((row) => (row.key === 3 ? { ...row, preview: { suggested_amount: 4000 } } : row))
    expect(bulkTotal(previewed)).toBe(5000)
  })
})

describe('live bulk rows', () => {
  const preview = { cap: '5000.00', suggested_amount: '5000.00' }

  it('is over the cap by what is typed above it', () => {
    expect(rowOverCap({ amount: '6500.5', preview })).toBe(1500.5)
    expect(rowOverCap({ amount: '4000', preview })).toBe(0)
  })

  it('reads the suggestion when nothing is typed, and never flags an unknown cap', () => {
    expect(rowOverCap({ amount: '', preview })).toBe(0)
    expect(rowOverCap({ amount: '9000', preview: { cap: null } })).toBe(0)
    expect(rowOverCap({ amount: '9000', preview: null })).toBe(0)
  })

  it('names the earlier row a row repeats', () => {
    const rows = [
      { key: 'a', employee: 'E1', pay_period: '10' },
      { key: 'b', employee: 'E1', pay_period: '11' },
      { key: 'c', employee: '', pay_period: '' },
      { key: 'd', employee: 'E1', pay_period: '10' },
    ]
    expect(repeatedRows(rows)).toEqual({ d: 1 })
  })
})

describe('an adopted advance', () => {
  const preview = {
 cap: '60000',
suggested_amount: '64600',
suggested_from: 'ADVANCE',
    adopt_advance: { id: 128, advance_amount: '64600', disbursed_amount: '60000' } 
}

  it('starts from what was applied for, which may be above the max', () => {
    expect(rowOverCap({ amount: '64600', preview })).toBe(4600)
  })

  it('refuses less than the advance already paid out', () => {
    expect(rowBelowPaidOut({ amount: '59000', preview })).toBe(true)
    expect(rowBelowPaidOut({ amount: '60000', preview })).toBe(false)
    expect(rowBelowPaidOut({ amount: '', preview })).toBe(false)
    expect(rowBelowPaidOut({ amount: '100', preview: { cap: '5' } })).toBe(false)
  })
})
