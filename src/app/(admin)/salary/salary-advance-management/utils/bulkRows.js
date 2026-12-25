/**
 * The selected advances as `DisburseModal` batch rows.
 *
 * Each row carries its recovery pay period: one employee can have an advance in several
 * periods, often for the same amount, and without the period the batch table showed the same
 * name and figure twice with nothing to tell them apart. Rows of one employee are kept next to
 * each other (stable, so their selection order within the employee is preserved).
 */
export const toBulkDisburseRows = (advances = []) => advances
  .map((row) => ({
    id: row.id,
    employeeName: row.employee_details?.employee_full_name || row.employee_name || '—',
    employeeId: row.employee_details?.employee_id || row.employee_id || '',
    periodName: row.recovery_period_name || row.recovery_start_period_name || '',
    outstanding: row.outstanding_to_disburse ?? row.advance_amount,
  }))
  .map((row, index) => ({ row, index }))
  .sort((a, b) => String(a.row.employeeId).localeCompare(String(b.row.employeeId)) || a.index - b.index)
  .map(({ row }) => row)
