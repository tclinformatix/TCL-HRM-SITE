export const SETTLEMENT_TYPE = { FULL: 'FULL', PARTIAL: 'PARTIAL' };

export const SETTLEMENT_TYPE_OPTIONS = [
  {
    value: SETTLEMENT_TYPE.FULL,
    label: 'Settle in full',
    description: 'Pays everything owed and closes the loan.',
  },
  {
    value: SETTLEMENT_TYPE.PARTIAL,
    label: 'Part payment',
    description: 'Pays some of it now. Payroll collects the rest.',
  },
];

export const RESCHEDULE_OPTIONS = [
  {
    value: 'FINISH_SOONER',
    label: 'Finish sooner',
    description: 'Keep the same monthly deduction, with fewer months left.',
  },
  {
    value: 'PAY_LESS',
    label: 'Pay less each month',
    description: 'Keep the same end date, with a smaller monthly deduction.',
  },
];

export const SETTLEMENT_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING', label: 'Pending Approval' },
  { value: 'APPROVED', label: 'Awaiting Payment' },
  { value: 'PARTIALLY_RECEIVED', label: 'Partially Received' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const REPAYMENT_SOURCE_OPTIONS = [
  { value: 'PAYROLL', label: 'Payroll' },
  { value: 'SETTLEMENT', label: 'Settlement' },
  { value: 'MANUAL', label: 'Manual entry' },
];

/** Statuses in which a settlement still stops another from being raised on its loan. */
export const OPEN_SETTLEMENT_STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'PARTIALLY_RECEIVED'];

export const PROOF_ACCEPT = '.pdf,.jpg,.jpeg,.png';

export const amountOf = (value) => Number(value) || 0;

const RECOVERABLE_LOAN_STATUSES = ['DISBURSED', 'ACTIVE'];

/** Paid out and still owed: the only loans there is anything to settle on. */
export const canSettleLoan = (loan) =>
  RECOVERABLE_LOAN_STATUSES.includes(String(loan?.status || '').toUpperCase()) &&
  amountOf(loan?.remaining_balance) > 0;

const link = (base, id, companyId) =>
  `${base}/settlements/${id}${companyId ? `?company=${encodeURIComponent(companyId)}` : ''}`;

export const settlementHref = (id, companyId) => link('/loan/loan-repayments', id, companyId);
export const mySettlementHref = (id, companyId) => link('/loan/my-loans', id, companyId);
export const loanHref = (id, companyId) =>
  `/loan/loan-management/${id}${companyId ? `?company=${encodeURIComponent(companyId)}` : ''}`;

/** What the receipt form opens on: a settlement's own wish, else cash, as a loan disbursement does. */
export const defaultReceiptMethod = (settlement) =>
  settlement?.preferred_payment_method || 'CASH';
