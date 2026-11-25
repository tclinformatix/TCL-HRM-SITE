/**
 * The two figures the create modal is about — what the employee is due and what is paid now —
 * and what follows from them. Pure, so the modal and its tests agree.
 *
 * `cap` is the system's predicted maximum: the salary still owed on the payroll route, the
 * advance limit on the advance route (`null` when it could not be worked out). It is advice:
 * going above it is allowed once confirmed, and the excess is recovered from the next payroll.
 */
const num = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export const payoutFigures = ({ route, amount, cap }) => {
  const payNow = Math.max(num(amount), 0)
  const known = cap !== null && cap !== undefined && cap !== ''
  const due = known ? Math.max(num(cap), 0) : null
  const over = known ? Math.max(payNow - due, 0) : 0
  const leftAfter = known ? Math.max(due - payNow, 0) : null
  return {
    route,
    payNow,
    due,
    over,
    leftAfter,
    isOver: over > 0,
    // On the payroll route the salary is paid in full and the rest becomes an advance.
    salaryPart: route === 'PAYROLL' && known ? Math.min(payNow, due) : null,
    advancePart: route === 'PAYROLL' ? over : payNow,
  }
}

/** Why the amount cannot be recorded yet, or `null`. */
export const amountProblem = ({ amount, figures, acknowledged }) => {
  const value = String(amount ?? '').trim()
  if (!value) return 'Enter the amount the employee needs.'
  if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) <= 0) return 'Enter an amount above zero, up to 2 decimals.'
  if (figures?.isOver && !acknowledged) return 'Confirm the amount above the predicted maximum.'
  return null
}

/** A bulk row is ready to preview once it names an employee and a period. */
export const rowReady = (row) => Boolean(row?.employee && row?.pay_period)

/** The rows the bulk endpoint takes, dropping empty lines. */
export const toBulkRows = (rows = []) => rows.filter(rowReady).map((row) => ({
  employee: row.employee,
  pay_period: row.pay_period,
  ...(String(row.amount ?? '').trim() ? { amount: String(row.amount).trim() } : {}),
  ...(row.remarks ? { remarks: row.remarks } : {}),
  acknowledge_over_cap: Boolean(row.acknowledge_over_cap),
}))

/** Sum of what a batch records. */
export const bulkTotal = (rows = []) => rows.filter(rowReady).reduce((sum, row) => {
  const amount = String(row.amount ?? '').trim()
  return sum + (amount ? num(amount) : num(row.preview?.suggested_amount))
}, 0)

/** How far a bulk row's amount is above its predicted maximum, live as the amount is typed. */
export const rowOverCap = (row) => {
  const cap = row?.preview?.cap
  if (cap === null || cap === undefined) return 0
  const typed = String(row.amount ?? '').trim()
  const amount = typed ? num(typed) : num(row.preview?.suggested_amount)
  return Math.max(Math.round((amount - num(cap)) * 100) / 100, 0)
}

/** The row number each ready row repeats (same employee and period as an earlier row), by key. */
export const repeatedRows = (rows = []) => {
  const first = new Map()
  const repeats = {}
  rows.forEach((row, index) => {
    if (!rowReady(row)) return
    const key = `${row.employee}|${row.pay_period}`
    if (first.has(key)) repeats[row.key] = first.get(key) + 1
    else first.set(key, index)
  })
  return repeats
}

/** Whether a bulk row records less than the adopted advance has already paid out (refused). */
export const rowBelowPaidOut = (row) => {
  const paidOut = num(row?.preview?.adopt_advance?.disbursed_amount)
  const typed = String(row?.amount ?? '').trim()
  return paidOut > 0 && typed !== '' && num(typed) < paidOut
}
