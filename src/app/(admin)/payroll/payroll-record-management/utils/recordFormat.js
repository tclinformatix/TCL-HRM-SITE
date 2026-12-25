import { formatMoney } from '@/core';

/** `formatCurrency` floors at zero, which would hide an over-deducted salary. */
export const taka = (amount) => `৳${formatMoney(amount)}`;

/** A change, always with its direction. */
export const signedTaka = (amount) => {
  const value = Number(amount) || 0;
  if (value === 0) return taka(0);
  return `${value > 0 ? '+' : '−'}${taka(Math.abs(value))}`;
};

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
