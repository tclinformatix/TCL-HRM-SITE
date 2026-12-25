import { formatMoney } from '@/core';

/** `formatCurrency` floors at zero, which would hide an over-deducted salary. */
export const taka = (amount) => `৳${formatMoney(amount)}`;

export const PAYMENT_STATUS_OPTIONS = [
  { value: 'UNPAID', label: 'Unpaid' },
  { value: 'PARTIAL', label: 'Part paid' },
  { value: 'PAID', label: 'Paid' },
];

export const RUN_STATUS_OPTIONS = [
  { value: 'CALCULATED', label: 'Calculated' },
  { value: 'FINALIZED', label: 'Finalized' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PAID', label: 'Paid' },
];
