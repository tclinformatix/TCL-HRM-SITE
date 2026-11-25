import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { RowLabel } from '@/components/accounting/BulkDisburseModal'
import { toBulkDisburseRows } from '../bulkRows'

const advance = (id, employee, period, amount = '5000.00') => ({
  id,
  employee_id: employee,
  employee_name: `Name ${employee}`,
  recovery_period_name: period,
  advance_amount: amount,
  outstanding_to_disburse: amount,
})

describe('toBulkDisburseRows', () => {
  it('carries each advance\'s recovery period', () => {
    const rows = toBulkDisburseRows([advance(1, 'E1', 'July 2026'), advance(2, 'E1', 'August 2026')])
    expect(rows.map((r) => r.periodName)).toEqual(['July 2026', 'August 2026'])
  })

  it('keeps one employee\'s advances together, in selection order', () => {
    const rows = toBulkDisburseRows([
      advance(1, 'E2', 'July 2026'),
      advance(2, 'E1', 'August 2026'),
      advance(3, 'E2', 'June 2026'),
      advance(4, 'E1', 'July 2026'),
    ])
    expect(rows.map((r) => r.id)).toEqual([2, 4, 1, 3])
  })

  it('falls back to the advance amount when nothing is disbursed yet', () => {
    const [row] = toBulkDisburseRows([{ ...advance(1, 'E1', 'July 2026'), outstanding_to_disburse: undefined }])
    expect(row.outstanding).toBe('5000.00')
  })

  it('tolerates a missing period', () => {
    const [row] = toBulkDisburseRows([{ id: 9, employee_id: 'E9' }])
    expect(row).toMatchObject({ periodName: '', employeeName: '—' })
  })
})

describe('RowLabel', () => {
  it('shows the period badge when the row has one', () => {
    const html = renderToStaticMarkup(<RowLabel row={{ employeeName: 'Rahim', employeeId: 'E1', periodName: 'July 2026' }} />)
    expect(html).toContain('July 2026')
    expect(html).toContain('row-period')
    expect(html).toContain('E1')
  })

  it('shows no badge for a loan row without a period', () => {
    const html = renderToStaticMarkup(<RowLabel row={{ employeeName: 'Rahim', employeeId: 'E1' }} />)
    expect(html).not.toContain('row-period')
  })
})
