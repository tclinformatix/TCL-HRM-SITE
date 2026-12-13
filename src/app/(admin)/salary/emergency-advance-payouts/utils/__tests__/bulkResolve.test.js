import { describe, expect, it } from 'vitest'

import {
  advanceAmountError, advanceMaxOf, describeRowErrors, nextActionKey, partitionByNextStep, runIdsOf,
  toAdvanceDisburseRows, toAdvanceRaiseRows, toPayrollInitialAmounts, toPayrollRows,
} from '../bulkResolve'
import { BULK_ACTIONS } from '../emergencyMeta'

const item = (id, resolution, extra = {}) => ({
  id, employee_id: `E${id}`, employee_name: `Employee ${id}`, pay_period_name: 'June 2026',
  location_name: 'Head Office', amount: '5000.00', over_cap_acknowledged: false, resolution, ...extra,
})

describe('BULK_ACTIONS', () => {
  it('covers exactly the three steps the list can take in bulk', () => {
    expect(Object.keys(BULK_ACTIONS).sort()).toEqual(['DISBURSE_ADVANCE', 'PAY_FROM_PAYROLL', 'START_ADVANCE'])
  })
})

describe('nextActionKey / runIdsOf', () => {
  it('reads a key or { key }', () => {
    expect(nextActionKey('START_ADVANCE')).toBe('START_ADVANCE')
    expect(nextActionKey({ key: 'PAY_FROM_PAYROLL' })).toBe('PAY_FROM_PAYROLL')
    expect(nextActionKey(null)).toBe('')
  })

  it('counts distinct payroll runs', () => {
    expect(runIdsOf([{ payroll: { run_id: 1 } }, { payroll: { run_id: 1 } }, { payroll: { run_id: 2 } }, {}]))
      .toEqual([1, 2])
  })
})

describe('partitionByNextStep', () => {
  it('drops records that moved on since the list loaded', () => {
    const { current, stale } = partitionByNextStep([
      item(1, { next_action: { key: 'PAY_FROM_PAYROLL' } }),
      item(2, { next_action: { key: 'NONE' } }),
    ], 'PAY_FROM_PAYROLL')
    expect(current.map((i) => i.id)).toEqual([1])
    expect(stale.map((i) => i.id)).toEqual([2])
  })
})

describe('payroll rows', () => {
  const items = [
    item(1, { pay_amount: '10000.00', payroll: { outstanding: '48500.00', net_salary: '48500.00', is_paid: false } }),
    item(2, { pay_amount: '92500.00', payroll: { outstanding: '92500.00', net_salary: '92500.00', is_paid: false } }),
  ]

  it('is keyed by employee id with the salary owed', () => {
    expect(toPayrollRows(items)[0]).toMatchObject({ id: 'E1', outstanding: '48500.00', location_name: 'Head Office' })
  })

  it('opens a part payment only where the record is for less than is owed', () => {
    expect(toPayrollInitialAmounts(items)).toEqual({ E1: '10000.00' })
    expect(toPayrollInitialAmounts([items[1]])).toBeNull()
  })
})

describe('advance rows', () => {
  it('disburses the advance each record waits on', () => {
    const rows = toAdvanceDisburseRows([
      item(1, { advance: { id: 77, outstanding_to_disburse: '3000.00', advance_amount: '5000.00' } }),
      item(2, { advance: null }),
    ])
    expect(rows).toEqual([{ id: 77, employeeName: 'Employee 1', employeeId: 'E1', periodName: 'June 2026', outstanding: '3000.00' }])
  })

  it('raises within the limit unless confirmed above it', () => {
    const limited = item(1, { headroom_evaluation: { headroom: { max_requestable: '4000' } } })
    const confirmed = item(2, { headroom_evaluation: { headroom: { max_requestable: '4000' } } }, { over_cap_acknowledged: true })
    expect(advanceMaxOf(limited)).toBe(4000)
    expect(advanceMaxOf(confirmed)).toBeNull()
    expect(toAdvanceRaiseRows([limited, confirmed]).map((r) => r.amount)).toEqual(['4000', '5000'])
  })

  it('checks the amount', () => {
    expect(advanceAmountError('abc', null)).toMatch(/decimals/)
    expect(advanceAmountError('0', null)).toMatch(/more than zero/)
    expect(advanceAmountError('4500', 4000)).toMatch(/Above/)
    expect(advanceAmountError('4000', 4000)).toBeNull()
  })
})

describe('describeRowErrors', () => {
  it('names each refused record', () => {
    expect(describeRowErrors([{ id: 3, error: 'On hold' }])).toBe('#3: On hold')
  })
})
