/**
 * What to tell someone who just voided a disbursement.
 *
 * Voiding touches three things — the voucher, any cheque written against it, and the bank
 * transaction behind it — and the three do not always end up in the same place. A cheque that
 * has already been presented cannot be cancelled, so ERP reports it under `needs_attention`
 * rather than failing the reversal; a voucher that was never posted is archived rather than
 * mirrored. A flat "Disbursement voided" hides exactly the cases someone has to act on.
 *
 * Shared by the loan and advance detail pages so both say the same thing about the same
 * outcome.
 */

const OUTCOME_LEAD = {
  REVERSED: (voucherNo) =>
    voucherNo
      ? `Disbursement voided. Reversing voucher ${voucherNo} posted.`
      : 'Disbursement voided and the ledger voucher reversed.',
  // Never posted, so there is nothing to mirror — the original is archived instead and no
  // balance ever moved. Worth saying plainly, or the absence of a reversing voucher reads
  // as a step that failed.
  CANCELLED: () =>
    'Disbursement voided. The voucher was never posted, so it was cancelled rather than reversed.',
  DELETED: () =>
    'Disbursement voided. The voucher was never posted, so it was removed rather than reversed.',
  ALREADY_REVERSED: () =>
    'This disbursement was already reversed in the ledger. Nothing further was posted.',
}

const count = (items, singular, plural) =>
  `${items.length} ${items.length === 1 ? singular : plural}`

export const voidOutcomeMessage = (response) => {
  const outcome = response?.outcome
  const lead = (OUTCOME_LEAD[outcome] || (() => 'Disbursement voided.'))(response?.voucher_no)

  const parts = []
  const cheques = response?.cheques_unwound || []
  const transactions = response?.bank_transactions_unwound || []
  const attention = response?.needs_attention || []

  if (cheques.length) parts.push(`${count(cheques, 'cheque', 'cheques')} cancelled`)
  if (transactions.length) {
    parts.push(`${count(transactions, 'bank transaction', 'bank transactions')} reversed`)
  }

  let message = parts.length ? `${lead} ${parts.join(', ')}.` : lead

  // Last, and unabbreviated. This is the half someone has to do something about.
  if (attention.length) {
    message += ` Needs attention: ${attention.join('; ')}.`
  }
  return message
}

/** The body of a 400, which `handleApiError` throws as a JSON string. */
const errorBody = (err) => {
  try {
    const body = JSON.parse(err?.message)
    return body && typeof body === 'object' ? body : null
  } catch {
    return null
  }
}

/**
 * The refusal ERP-side batch vouchers produce: `{ voucher_no, siblings: [...] }` when the
 * voucher also pays other disbursements and has to be voided with them, else `null`.
 */
export const sharedVoucherRefusal = (err) => {
  const body = errorBody(err)
  return body?.code === 'SHARED_VOUCHER' ? body : null
}

/** A failed void, as a sentence rather than the raw JSON a 400 arrives as. */
export const voidErrorMessage = (err) =>
  errorBody(err)?.error || err?.message || 'Failed to void the disbursement.'

export default voidOutcomeMessage
