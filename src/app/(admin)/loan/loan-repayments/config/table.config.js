import {
  formatDateText,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeStatusColumn,
  makeTextMetaColumn,
  makeVoucherColumn,
} from '@/core';
import { amountOf } from '../utils/settlementFormat';

const employeeColumn = () =>
  makeEmployeeColumn({
    key: 'employee_full_name',
    label: 'Employee',
    getEmployee: (row) => ({
      employee_full_name: row.employee_full_name,
      employee_id: row.employee_id,
      department: row.employee_department,
    }),
  });

const howPaid = (row) =>
  row.source === 'PAYROLL'
    ? row.pay_period_name || row.payroll_run_name
    : [row.payment_method, row.reference_no].filter(Boolean).join(' · ') || row.remarks;

/** Principal and interest are only worth a column once some loan charges interest. */
export const buildRepaymentColumns = ({ companyId, showInterest = false } = {}) => [
  makeDateColumn({ key: 'repayment_date', label: 'Date', tone: 'emphasis' }),
  employeeColumn(),
  makeTextMetaColumn({
    key: 'loan_type_name',
    label: 'Loan',
    getPrimary: (row) => row.loan_type_name,
    getSecondary: (row) => `Loan #${row.loan_id}`,
  }),
  makeTextMetaColumn({
    key: 'source',
    label: 'Paid Through',
    getPrimary: (row) => row.source_label,
    getSecondary: howPaid,
  }),
  makeCurrencyColumn({ key: 'amount_paid', label: 'Amount', tone: 'success' }),
  ...(showInterest
    ? [
        makeCurrencyColumn({ key: 'principal_amount', label: 'Principal', weight: 'medium' }),
        makeCurrencyColumn({ key: 'interest_amount', label: 'Interest', weight: 'medium' }),
      ]
    : []),
  makeCurrencyColumn({ key: 'balance_after', label: 'Balance After', weight: 'medium' }),
  makeVoucherColumn({ key: 'voucher', label: 'Voucher', companyId }),
];

export const buildSettlementColumns = ({ own = false } = {}) => [
  makeTextMetaColumn({
    key: 'id',
    label: 'Settlement',
    getPrimary: (row) => `#${row.id} · ${row.settlement_type_label}`,
    getSecondary: (row) => row.loan_type_name,
  }),
  ...(own ? [] : [employeeColumn()]),
  makeDateColumn({ key: 'settlement_date', label: 'Expected Date', tone: 'emphasis' }),
  makeCurrencyColumn({ key: 'amount', label: 'Requested' }),
  makeCurrencyColumn({ key: 'amount_received', label: 'Received', tone: 'success' }),
  makeCurrencyColumn({ key: 'loan_balance', label: 'Loan Balance', weight: 'medium' }),
  makeStatusColumn({ key: 'status', label: 'Status', displayKey: 'status_label' }),
];

export const buildOpenLoanColumns = ({ showInterest = false } = {}) => [
  employeeColumn(),
  makeTextMetaColumn({
    key: 'loan_type_name',
    label: 'Loan',
    getPrimary: (row) => row.loan_type_name,
    getSecondary: (row) => `#${row.id} · ${formatDateText(row.loan_date)}`,
  }),
  makeCurrencyColumn({ key: 'loan_amount', label: 'Loan Amount', weight: 'medium' }),
  makeCurrencyColumn({ key: 'total_paid', label: 'Repaid', tone: 'success', weight: 'medium' }),
  makeCurrencyColumn({ key: 'remaining_balance', label: 'Balance' }),
  ...(showInterest
    ? [makeCurrencyColumn({ key: 'interest_outstanding', label: 'Interest Left', weight: 'medium' })]
    : []),
  makeCurrencyColumn({
    key: 'arrears',
    label: 'Carried Over',
    tone: 'danger',
    getValue: (row) => (amountOf(row.arrears) > 0 ? row.arrears : null),
  }),
  makeCurrencyColumn({ key: 'next_deduction', label: 'Next Deduction', weight: 'medium' }),
  makeStatusColumn({
    key: 'settlement_status',
    label: 'Settlement',
    displayKey: 'settlement_status_label',
    emptyText: 'None',
  }),
];
