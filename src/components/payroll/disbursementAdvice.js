/**
 * Pure helpers behind the Disburse window's bank-advice controls.
 *
 * Kept out of the component so the rules — which letters may be attached, what a line
 * pays, and how detaching puts the batch back — can be tested without rendering it.
 */

/**
 * Letters a batch may be paid against: issued ones, and drafts (issued by the batch
 * that pays them). Cancelled and disbursed letters are never offered.
 */
export const ATTACHABLE_STATUSES = ['ISSUED', 'DRAFT']

export const attachableAdvices = (advices) =>
  (advices || []).filter((advice) => ATTACHABLE_STATUSES.includes(advice?.status))

/** Dropdown label for an advice: reference, status, head-count and total. */
export const adviceOptionLabel = (advice, formatMoney = (v) => String(v)) => {
  const status = advice.status === 'DRAFT' ? ' (Draft)' : ''
  return `${advice.reference_no}${status} — ${advice.employee_count ?? 0} employee(s)`
    + ` · ${formatMoney(advice.total_amount)}`
}

/**
 * What a batch against this letter pays the line's employee now: what is left on the
 * line once earlier batches under the same letter are counted. Falls back to the line
 * amount for a server that does not report progress.
 */
export const adviceRowAmount = (line) => {
  const raw = line?.remaining ?? line?.amount
  const value = parseFloat(raw)
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

/** A line with nothing left to pay under its letter. */
export const isLineSettled = (line) =>
  line?.settled === true || (line?.remaining != null && adviceRowAmount(line) <= 0)

/**
 * The batch as it stood before a letter was attached, so detaching it (the ×) puts
 * the window back exactly as the user left it — selection, part-payments and the
 * free-text reference.
 */
export const snapshotBatch = ({ selectedIds, amounts, adviceRef }) => ({
  selectedIds: new Set(selectedIds || []),
  amounts: { ...(amounts || {}) },
  adviceRef: adviceRef || '',
})

export const restoreBatch = (snapshot) => ({
  selectedIds: new Set(snapshot?.selectedIds || []),
  amounts: { ...(snapshot?.amounts || {}) },
  adviceRef: snapshot?.adviceRef || '',
})

/**
 * `{ [employeeId]: '12500.00' }` for the selected people paid less than they are owed —
 * what a letter raised from this batch should advise for them.
 */
export const partialAmountsFor = (selected, payAmountOf, outstandingOf) => {
  const result = {}
  ;(selected || []).forEach((row) => {
    const pay = payAmountOf(row)
    if (pay < outstandingOf(row) - 0.001) result[String(row.id)] = pay.toFixed(2)
  })
  return result
}

/** Index of a step by key, or 0 — used to stay on a step when the step list changes. */
export const stepIndexOf = (steps, key) => {
  const index = (steps || []).findIndex((step) => step.key === key)
  return index < 0 ? 0 : index
}
