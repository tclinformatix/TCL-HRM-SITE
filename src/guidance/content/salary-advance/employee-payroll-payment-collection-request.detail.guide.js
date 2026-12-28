import { defineGuide } from '../../schema.js'

/**
 * Employee Early Payout Details — src/app/(admin)/salary/employee-early-payouts/[id]/
 */
export default defineGuide({
  key: 'employee-payroll-payment-collection-request/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Employee Early Payout Details',
  route: '/salary/employee-early-payouts/{request}',
  entry: {
    row: 'employee-payroll-payment-collection-request.list',
    route: '/salary/employee-early-payouts',
  },
  summary: 'Full HR and Finance detail view for an employee’s early payout request: signatory approvals, Mark as Paid settlement, application PDF download, and itemized payroll snapshot.',
  audience: 'HR, Payroll, and Finance administrators.',
  actions: [
    {
      anchor: 'employee-payroll-payment-collection-request/detail.header',
      label: 'Header actions',
      does: 'Hosts workflow controls (**Edit**, **Submit**, **Delete**, **Audit History**) and signatory review strip.',
    },
    {
      anchor: 'employee-payroll-payment-collection-request/detail.mark-paid',
      label: 'Mark as Paid',
      does: 'Marks an approved early payout as paid with confirmation guard.',
      permission: 'mark-as-pay',
    },
    {
      anchor: 'employee-payroll-payment-collection-request/detail.pdf',
      label: 'View PDF',
      does: 'Opens the formal early payout PDF in a new tab.',
    },
    {
      anchor: 'employee-payroll-payment-collection-request/detail.breakdown',
      label: 'Payroll breakdown',
      does: 'Displays the full earnings, deductions, and net payable salary snapshot from the payroll run.',
    },
    {
      anchor: 'employee-payroll-payment-collection-request/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves edits to reason and remarks on an editable request.',
      permission: 'update',
    },
  ],
  flows: [
    {
      id: 'settle-early-payout',
      title: 'Approve and mark an early payout paid',
      steps: [
        {
          anchor: 'employee-payroll-payment-collection-request/detail.header',
          title: 'Complete approvals',
          text: 'Submit the draft request and record signatory approvals in the header.',
        },
        {
          anchor: 'employee-payroll-payment-collection-request/detail.mark-paid',
          title: 'Confirm settlement',
          text: 'Click **Mark as Paid** and confirm to record settlement.',
          permission: 'mark-as-pay',
          result: 'Request status updates to Paid.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Employee Early Payout Details',
      caption: 'Overview, signatory workflow, Mark as Paid settlement, and payroll breakdown.',
    },
  ],
  related: [
    'employee-payroll-payment-collection-request',
    'salary-advance-management',
    'emergency-advance-payout',
  ],
})
