import { describe, expect, it } from 'vitest'

import {
  adviceOptionLabel,
  adviceRowAmount,
  attachableAdvices,
  isLineSettled,
  partialAmountsFor,
  restoreBatch,
  snapshotBatch,
  stepIndexOf,
} from '../disbursementAdvice'

describe('attachableAdvices', () => {
  it('offers issued and draft letters only', () => {
    const advices = [
      { id: 1, status: 'ISSUED' },
      { id: 2, status: 'DRAFT' },
      { id: 3, status: 'DISBURSED' },
      { id: 4, status: 'CANCELLED' },
    ]
    expect(attachableAdvices(advices).map((a) => a.id)).toEqual([1, 2])
  })

  it('tolerates a missing list', () => {
    expect(attachableAdvices(null)).toEqual([])
  })
})

describe('adviceOptionLabel', () => {
  it('marks drafts and shows the head-count and total', () => {
    const label = adviceOptionLabel(
      { reference_no: 'ADV/1', status: 'DRAFT', employee_count: 3, total_amount: '100.00' },
      (v) => `৳${v}`)
    expect(label).toBe('ADV/1 (Draft) — 3 employee(s) · ৳100.00')
  })

  it('leaves issued letters unmarked', () => {
    expect(adviceOptionLabel({ reference_no: 'ADV/2', status: 'ISSUED', employee_count: 1, total_amount: 5 }))
      .toBe('ADV/2 — 1 employee(s) · 5')
  })
})

describe('adviceRowAmount', () => {
  it('pays what is left on the line', () => {
    expect(adviceRowAmount({ amount: '20000.00', remaining: '5000.00' })).toBe(5000)
  })

  it('falls back to the line amount when progress is not reported', () => {
    expect(adviceRowAmount({ amount: '20000.00' })).toBe(20000)
  })

  it('never goes negative or NaN', () => {
    expect(adviceRowAmount({ remaining: '-3' })).toBe(0)
    expect(adviceRowAmount({})).toBe(0)
  })
})

describe('isLineSettled', () => {
  it('trusts the server flag', () => {
    expect(isLineSettled({ settled: true, remaining: '10' })).toBe(true)
  })

  it('treats nothing remaining as settled', () => {
    expect(isLineSettled({ amount: '10', remaining: '0.00' })).toBe(true)
  })

  it('treats a line without progress as open', () => {
    expect(isLineSettled({ amount: '10' })).toBe(false)
  })
})

describe('snapshotBatch / restoreBatch', () => {
  it('round-trips the batch without sharing state', () => {
    const selectedIds = new Set(['E1', 'E2'])
    const amounts = { E1: '100.00' }
    const snap = snapshotBatch({ selectedIds, amounts, adviceRef: 'free text' })

    // Mutating the live state after the snapshot must not leak into it.
    selectedIds.add('E3')
    amounts.E2 = '5'

    const restored = restoreBatch(snap)
    expect([...restored.selectedIds]).toEqual(['E1', 'E2'])
    expect(restored.amounts).toEqual({ E1: '100.00' })
    expect(restored.adviceRef).toBe('free text')
  })

  it('restores an empty batch from nothing', () => {
    const restored = restoreBatch(null)
    expect(restored.selectedIds.size).toBe(0)
    expect(restored.amounts).toEqual({})
    expect(restored.adviceRef).toBe('')
  })
})

describe('partialAmountsFor', () => {
  const owed = { E1: 1000, E2: 500 }
  const outstandingOf = (row) => owed[row.id]

  it('names only the people paid less than they are owed', () => {
    const pay = { E1: 400, E2: 500 }
    expect(partialAmountsFor([{ id: 'E1' }, { id: 'E2' }], (r) => pay[r.id], outstandingOf))
      .toEqual({ E1: '400.00' })
  })

  it('is empty for a batch paid in full', () => {
    expect(partialAmountsFor([{ id: 'E1' }], () => 1000, outstandingOf)).toEqual({})
  })
})

describe('stepIndexOf', () => {
  const steps = [{ key: 'employees' }, { key: 'payment' }, { key: 'review' }]

  it('finds the step after the list changes', () => {
    expect(stepIndexOf(steps, 'payment')).toBe(1)
  })

  it('falls back to the first step', () => {
    expect(stepIndexOf(steps, 'amounts')).toBe(0)
  })
})
