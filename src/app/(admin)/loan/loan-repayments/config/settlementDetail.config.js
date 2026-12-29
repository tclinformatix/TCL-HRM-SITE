import { buildEmployeeProfileSection, formatCurrency, formatDateText } from '@/core';
import { SETTLEMENT_TYPE, amountOf } from '../utils/settlementFormat';

const half = { xl: 6, lg: 6, md: 6 };
const wide = { xl: 12, lg: 12, md: 12 };
const who = (info) => info?.employee_full_name || info?.full_name || info?.name || null;

const whenAndWho = (date, info) =>
  [date ? formatDateText(date) : null, who(info)].filter(Boolean).join(' · ') || null;

export const settlementStats = (record) => {
  const left = record.quote ? amountOf(record.quote.receivable) : 0;
  const full = record.settlement_type === SETTLEMENT_TYPE.FULL;
  return [
    {
      label: 'Requested',
      icon: 'solar:document-text-broken',
      value: formatCurrency(record.amount),
      sub: record.settlement_type_label,
      variant: 'primary',
    },
    {
      label: 'Received',
      icon: 'solar:card-recive-broken',
      value: formatCurrency(record.amount_received),
      sub:
        amountOf(record.interest_received) > 0
          ? `incl. ${formatCurrency(record.interest_received)} interest`
          : `${record.receipts.filter((receipt) => receipt.status === 'RECEIVED').length} payment(s)`,
      variant: 'success',
    },
    {
      label: 'Still to Receive',
      icon: 'solar:clock-circle-broken',
      value: record.quote ? formatCurrency(left) : '—',
      sub: record.quote ? (full ? 'if paid today' : 'of this request') : 'settlement closed',
      variant: left > 0 ? 'warning' : 'secondary',
    },
    {
      label: 'Loan Balance',
      icon: 'solar:wallet-money-broken',
      value: formatCurrency(record.loan_balance),
      sub: record.loan_details?.status_label,
      variant: amountOf(record.loan_balance) > 0 ? 'danger' : 'success',
    },
  ];
};

export const settlementSections = (record, { own = false } = {}) => {
  const partial = record.settlement_type === SETTLEMENT_TYPE.PARTIAL;
  const loan = record.loan_details || {};
  const interestOn = Boolean(record.quote?.interest_enabled) || amountOf(record.interest_received) > 0;
  const closing = record.close_reason || (record.closed_at && record.closed_by_info);

  return [
    {
      title: 'Settlement',
      titleIcon: 'solar:card-recive-broken',
      ...half,
      md: 12,
      fields: [
        { label: 'Type', value: record.settlement_type_label, ...half },
        { label: 'Expected Payment Date', value: record.settlement_date, type: 'date', ...half },
        {
          label: 'After Payment',
          value: record.reschedule_option_label,
          hidden: !partial,
          ...half,
        },
        {
          label: 'Paying By',
          value: record.preferred_payment_method_label || 'Not decided',
          ...half,
        },
        {
          label: 'Interest',
          value: record.waive_interest ? 'Waived' : record.interest_method_label,
          hidden: !interestOn && !record.waive_interest,
          ...half,
        },
        {
          label: 'Waiver Reason',
          value: record.waiver_reason,
          type: 'textBlock',
          hidden: !record.waiver_reason,
          ...wide,
        },
        {
          label: 'Reason',
          value: record.reason,
          type: 'textBlock',
          hidden: !record.reason,
          ...wide,
        },
        {
          label: 'Remarks',
          value: record.remarks,
          type: 'textBlock',
          hidden: own || !record.remarks,
          ...wide,
        },
        { label: 'Raised', value: whenAndWho(record.created_at, record.created_by_info), ...half },
        {
          label: 'Approved',
          value: whenAndWho(record.approved_at, record.approved_by_info),
          hidden: !record.approved_at,
          ...half,
        },
        {
          label: 'Closed',
          value: whenAndWho(record.closed_at, record.closed_by_info),
          hidden: !record.closed_at,
          ...half,
        },
        {
          label: record.closed_short ? 'Closed Before Full Payment' : 'Closing Note',
          value: record.close_reason,
          type: 'textBlock',
          hidden: !closing || !record.close_reason,
          ...wide,
        },
      ],
    },
    {
      title: 'Loan',
      titleIcon: 'solar:hand-money-broken',
      ...half,
      md: 12,
      fields: [
        { label: 'Loan Type', value: loan.loan_type_name, ...half },
        { label: 'Loan Date', value: loan.loan_date, type: 'date', ...half },
        { label: 'Loan Amount', value: loan.loan_amount, type: 'currency', ...half },
        { label: 'Repaid', value: loan.total_paid, type: 'currency', ...half },
        { label: 'Balance', value: loan.remaining_balance, type: 'currency', ...half },
        { label: 'Monthly Deduction', value: loan.installment_amount, type: 'currency', ...half },
      ],
    },
    ...(own ? [] : [buildEmployeeProfileSection(record, { xl: 12, lg: 12 })]),
  ];
};
