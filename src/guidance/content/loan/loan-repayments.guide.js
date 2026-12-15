import { defineGuide } from '../../schema.js'

/**
 * Loan Repayments — src/app/(admin)/loan/loan-repayments/
 */
export default defineGuide({
  key: 'loan-repayments',
  version: 1,
  updated: '2026-12-01',
  module: 'Loan',
  title: 'Loan Repayments',
  route: '/loan/loan-repayments',
  summary: 'Record immutable full-balance loan settlements outside regular payroll deductions and audit every completed settlement by pay period or date range.',
  audience: 'Payroll and Finance administrators.',
  sections: [
    {
      title: 'Full-balance settlement rule',
      body: 'Manual loan repayments always settle the **entire remaining balance** of an active or disbursed loan in one entry and immediately mark the loan **Completed**. Partial manual repayments are not permitted, and saved repayments cannot be edited or deleted.',
    },
  ],
  actions: [
    {
      anchor: 'loan-repayments.filters.create',
      label: 'Record Full Repayment',
      does: 'Opens the modal to select a disbursed or active loan and settle its full remaining balance.',
      permission: 'create',
    },
    {
      anchor: 'loan-repayments.kpis',
      label: 'Summary KPI strip',
      does: 'Shows Total Repayments count, Total Amount Paid, and Total Principal settled.',
    },
    {
      anchor: 'loan-repayments.filters',
      label: 'Filters',
      does: 'Filters recorded repayments by Pay Period, Date From, and Date To.',
    },
    {
      anchor: 'loan-repayments.list',
      label: 'Loan repayments list',
      does: 'Lists immutable repayment entries. Click any row or View Details to open the read-only details modal.',
    },
    {
      anchor: 'loan-repayments.record-modal.submit',
      label: 'Record Final Payment & Close Loan',
      does: 'Posts the final settlement payment and closes the selected loan immediately.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'record-full-repayment',
      title: 'Record a full loan repayment',
      steps: [
        {
          anchor: 'loan-repayments.filters.create',
          title: 'Open the settlement modal',
          text: 'Click **Record Full Repayment**.',
          next: 'click',
        },
        {
          anchor: 'loan-repayments.record-modal.submit',
          title: 'Choose loan, pay period, and date',
          text: 'Select the eligible loan to auto-fill its exact remaining balance, pick the **Pay Period** and **Repayment Date**, then click **Record Final Payment & Close Loan**.',
          result: 'The repayment is recorded and the loan account closes.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Loan Repayments',
      caption: 'Full-balance settlement history with KPI totals and pay-period filters.',
    },
    {
      id: 'record',
      title: 'Record Full Loan Repayment',
      open: ['loan-repayments.filters.create'],
    },
  ],
  mask: ['loan-repayments.list'],
  related: ['loan-management', 'loan-calculator', 'loan-reports'],
})
