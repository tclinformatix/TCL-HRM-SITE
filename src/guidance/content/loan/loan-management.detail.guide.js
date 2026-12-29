import { defineGuide } from '../../schema.js'

/**
 * Loan Details — src/app/(admin)/loan/loan-management/[id]/
 */
export default defineGuide({
  key: 'loan-management/detail',
  version: 2,
  updated: '2026-12-27',
  module: 'Loan',
  title: 'Loan Details',
  route: '/loan/loan-management/{loan}',
  entry: {
    row: 'loan-management.list',
    route: '/loan/loan-management',
  },
  summary: 'Complete loan record for HR and Finance: approval signatory strip, disbursement posting and voiding, printable loan statement and application PDFs, repayment schedule, employee loan history, and amortization table.',
  audience: 'HR, Payroll, and Finance administrators.',
  actions: [
    {
      anchor: 'loan-management/detail.header',
      label: 'Header',
      does: 'Shows employee name, status, signatory actions, and **Edit**, **Delete**, and **Audit History** controls.',
    },
    {
      anchor: 'loan-management/detail.disburse',
      label: 'Disburse',
      does: 'Opens the ERP accounting disbursement modal to post a payout voucher for an approved loan.',
      permission: 'disburse',
    },
    {
      anchor: 'loan-management/detail.settle',
      label: 'Settle Loan',
      does: 'Starts a full or part payment outside payroll. Needs the create permission on Loan Repayments.',
    },
    {
      anchor: 'loan-management/detail.settlements',
      label: 'Loan Settlements',
      does: 'Lists the settlements raised on this loan, once there is one.',
    },
    {
      anchor: 'loan-management/detail.statement',
      label: 'Loan Statement',
      does: 'Opens the printable PDF loan statement with repayment ledger.',
      permission: 'export',
    },
    {
      anchor: 'loan-management/detail.stats',
      label: 'Summary KPI strip',
      does: 'Displays Loan Amount, Recovered amount and percentage, Outstanding balance, and Per-Period installment.',
    },
    {
      anchor: 'loan-management/detail.vouchers',
      label: 'Disbursement & Ledger Voucher',
      does: 'Lists posted ERP disbursement vouchers for this loan with void capability when permitted.',
    },
    {
      anchor: 'loan-management/detail.edit.submit',
      label: 'Update Loan',
      does: 'Saves changes made to a draft loan request.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Loan Details',
      caption: 'KPI summary, borrower profile, ERP disbursement vouchers, and repayment schedules.',
    },
  ],
  mask: ['loan-management/detail.stats'],
  related: ['loan-management', 'loan-repayments', 'loan-repayments/settlement', 'loan-reports'],
})
