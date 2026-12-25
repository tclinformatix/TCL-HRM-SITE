import { defineGuide } from '../../schema.js'

/**
 * Salary Advance Details — src/app/(admin)/salary/salary-advance-management/[id]/
 */
export default defineGuide({
  key: 'salary-advance-management/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Advance Details',
  route: '/salary/salary-advance-management/{advance}',
  entry: {
    row: 'salary-advance-management.list',
    route: '/salary/salary-advance-management',
  },
  summary: 'Full HR and Finance workspace for a single salary advance: signatory approval actions, disbursement and voucher voiding, payroll salary conversion, statement & application PDFs, recovery schedule, and employee advance history.',
  audience: 'HR, Payroll, and Finance administrators.',
  actions: [
    {
      anchor: 'salary-advance-management/detail.header',
      label: 'Header actions',
      does: 'Provides workflow actions (**Submit**, **Approve**, **Reject**, **Edit**, **Delete**, **Audit History**) and **Download Application** PDF export.',
    },
    {
      anchor: 'salary-advance-management/detail.disburse',
      label: 'Disburse',
      does: 'Opens the accounting modal to disburse an approved or partially disbursed advance via Cash, Bank, or Cheque.',
      permission: 'disburse',
    },
    {
      anchor: 'salary-advance-management/detail.convert',
      label: 'Convert to Salary Payment',
      does: 'Settles an undisbursed advance directly against an already-approved payroll run when salary was approved first.',
      permission: 'disburse',
    },
    {
      anchor: 'salary-advance-management/detail.statement',
      label: 'Statement PDF',
      does: 'Opens the printable PDF statement summarizing the advance, vouchers, and recovery ledger.',
    },
    {
      anchor: 'salary-advance-management/detail.stats',
      label: 'Summary KPIs',
      does: 'Shows **Advance Amount**, **Total Recovered**, **Outstanding Balance**, and **Recovery Progress**.',
    },
    {
      anchor: 'salary-advance-management/detail.vouchers',
      label: 'Disbursement & Ledger Voucher',
      does: 'Lists posted ERP vouchers for this advance with void capability before payroll recovery begins.',
    },
    {
      anchor: 'salary-advance-management/detail.edit.submit',
      label: 'Update Advance',
      does: 'Saves updates to draft amount, recovery period, loan adjustments, or outstanding skips.',
      permission: 'update',
    },
  ],
  flows: [
    {
      id: 'disburse-or-convert-advance',
      title: 'Disburse or convert an approved advance',
      steps: [
        {
          anchor: 'salary-advance-management/detail.disburse',
          title: 'Post disbursement voucher',
          text: 'Click **Disburse** for an approved advance (or **Convert to Salary Payment** if that period’s payroll is already approved).',
          permission: 'disburse',
          result: 'Payment and accounting voucher are recorded, updating the disbursement ledger.',
        },
        {
          anchor: 'salary-advance-management/detail.vouchers',
          title: 'Verify ledger vouchers',
          text: 'Inspect posted voucher numbers, cheque details, and amounts in **Disbursement & Ledger Voucher**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Advance Details',
      caption: 'KPI summary, conversion banner, ERP vouchers, recovery schedule, and history.',
    },
  ],
  mask: ['salary-advance-management/detail.stats'],
  related: ['salary-advance-management', 'salary-advance-reports', 'emergency-advance-payout'],
})
