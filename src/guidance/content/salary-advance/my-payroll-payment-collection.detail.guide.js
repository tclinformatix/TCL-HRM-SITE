import { defineGuide } from '../../schema.js'

/**
 * My Early Payout Details — src/app/(admin)/salary/my-early-payouts/[id]/
 */
export default defineGuide({
  key: 'my-payroll-payment-collection/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Early Payout Details',
  route: '/salary/my-early-payouts/{request}',
  entry: {
    row: 'my-payroll-payment-collection.list',
    route: '/salary/my-early-payouts',
  },
  summary: 'Detailed view of an employee’s early payout request, including approval signatory workflow, PDF download, auto-close notices, and full payroll earnings/deductions snapshot.',
  audience: 'All employees.',
  actions: [
    {
      anchor: 'my-payroll-payment-collection/detail.header',
      label: 'Header actions',
      does: 'Provides signatory approval state, **Edit**, **Submit**, and **Delete** actions when eligible.',
    },
    {
      anchor: 'my-payroll-payment-collection/detail.pdf',
      label: 'View PDF',
      does: 'Opens the formal early payout application PDF in a new tab.',
    },
    {
      anchor: 'my-payroll-payment-collection/detail.breakdown',
      label: 'Payroll breakdown',
      does: 'Shows the exact gross earnings, statutory deductions, advance/loan recoveries, and net payable salary for the payroll run.',
    },
  ],
  flows: [
    {
      id: 'submit-my-early-payout',
      title: 'Submit an early payout request',
      steps: [
        {
          anchor: 'my-payroll-payment-collection/detail.header',
          title: 'Submit draft for approval',
          text: 'Review the payroll snapshot and click **Submit** in the header when ready.',
          permission: 'submit',
          result: 'Request moves to Pending Approval.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Early Payout Details',
      caption: 'Overview, PDF export, and payroll earnings/deductions snapshot.',
    },
  ],
  related: ['my-payroll-payment-collection', 'my-advances'],
})
