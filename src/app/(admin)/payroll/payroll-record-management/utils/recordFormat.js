import { formatMoney } from '@/core';

/** `formatCurrency` floors at zero, which would hide an over-deducted salary. */
export const taka = (amount) => `৳${formatMoney(amount)}`;

/** A change, always with its direction. */
export const signedTaka = (amount) => {
  const value = Number(amount) || 0;
  if (value === 0) return taka(0);
  return `${value > 0 ? '+' : '−'}${taka(Math.abs(value))}`;
};

const notFinal = ({ records, not_final_records, not_final_net }) => {
  if (!not_final_records) return undefined;
  return not_final_records === records ? 'Not final yet' : `${taka(not_final_net)} not final`;
};

/** The five amounts of a list's totals row. */
export const amountKpis = (totals) => [
  { key: 'monthly', label: 'Total Monthly Salary', value: taka(totals.monthly_total), variant: 'primary' },
  { key: 'deductions', label: 'Total Deductions', value: taka(totals.deductions_total), variant: 'danger' },
  {
    key: 'net',
    label: 'Net Payable',
    value: taka(totals.net_payable),
    sub: notFinal(totals),
    variant: 'success',
  },
  { key: 'paid', label: 'Paid', value: taka(totals.paid), variant: 'info' },
  { key: 'due', label: 'Still Due', value: taka(totals.outstanding), variant: 'warning' },
];

export const PAYMENT_STATUS_OPTIONS = [
  { value: 'UNPAID', label: 'Unpaid' },
  { value: 'PARTIAL', label: 'Part paid' },
  { value: 'PAID', label: 'Paid' },
];

/** Checks worth making before paying. `change_limit` only applies to a large change. */
export const UNUSUAL_PAY_FIELDS = [
  {
    key: 'flag',
    label: 'Unusual Pay',
    placeholder: 'All pay',
    options: [
      { value: 'ANY', label: 'Anything unusual' },
      { value: 'LARGE_CHANGE', label: 'Large change from last period' },
      { value: 'NO_TAKE_HOME', label: 'No take-home pay' },
      { value: 'DEDUCTIONS_EXCEED', label: 'Deductions exceed pay' },
    ],
  },
  {
    key: 'change_limit',
    label: 'Large Change Means',
    placeholder: '20% or more',
    options: ['10', '20', '30', '50'].map((value) => ({ value, label: `${value}% or more` })),
  },
];

/** Why a row is flagged, short enough to sit under its net pay. */
export const flagReasons = ({ flags = [], earlier }) =>
  flags.map((flag) => {
    if (flag === 'LARGE_CHANGE') {
      const percent = Math.abs(earlier.change_percent);
      return {
        key: flag,
        text: `${earlier.change_percent < 0 ? 'Down' : 'Up'} ${percent}%`,
        detail: `${earlier.period_name}: ${taka(earlier.net)}, now ${taka(earlier.period_net)}`,
      };
    }
    return flag === 'NO_TAKE_HOME'
      ? { key: flag, text: 'No take-home', detail: 'Pay was earned, but deductions used all of it' }
      : { key: flag, text: 'Over-deducted', detail: 'Deductions are more than the pay' };
  });

export const RUN_STATUS_OPTIONS = [
  { value: 'CALCULATED', label: 'Calculated' },
  { value: 'FINALIZED', label: 'Finalized' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PAID', label: 'Paid' },
];
