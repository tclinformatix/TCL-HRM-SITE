import { defineGuide } from '../../schema.js'

/**
 * My Early Payouts — src/app/(admin)/salary/my-early-payouts/
 */
export default defineGuide({
  key: 'my-payroll-payment-collection',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'My Early Payouts',
  route: '/salary/my-early-payouts',
  summary: 'Employee self-service portal to request early collection of an already-approved payroll salary balance and track approval and payment status.',
  audience: 'All employees.',
  sections: [
    {
      title: 'When Early Payout applies',
      body: 'Once a pay period’s payroll run is **Approved**, salary advances can no longer be taken against that period. Instead, request an Early Payout directly from that approved run.',
    },
  ],
  actions: [
    {
      anchor: 'my-payroll-payment-collection.filters.company',
      label: 'Company filter',
      does: 'Selects the employing company (automatically scoped for single-company employees).',
    },
    {
      anchor: 'my-payroll-payment-collection.filters.payroll_run',
      label: 'Payroll Run filter',
      does: 'Narrows your requests to a specific payroll run.',
    },
    {
      anchor: 'my-payroll-payment-collection.filters.status',
      label: 'Status filter',
      does: 'Filters requests by Draft, Pending Approval, Approved, Paid, Rejected, or Cancelled.',
    },
    {
      anchor: 'my-payroll-payment-collection.filters.create',
      label: 'Add Early Payout Request',
      does: 'Opens the form to request early salary payout from an approved payroll run.',
      permission: 'create',
    },
    {
      anchor: 'my-payroll-payment-collection.create.field.payroll_run',
      label: 'Payroll Run selector',
      does: 'Lists approved payroll runs with payable salary balance.',
      permission: 'create',
    },
    {
      anchor: 'my-payroll-payment-collection.create.field.reason',
      label: 'Reason',
      does: 'Records the justification reviewed by approvers.',
      permission: 'create',
    },
    {
      anchor: 'my-payroll-payment-collection.list',
      label: 'Requests list',
      does: 'Shows pay period, payroll run, payout amount, date, and status; click any row to inspect details and payroll breakdown.',
    },
  ],
  flows: [
    {
      id: 'request-my-early-payout',
      title: 'Request an early salary payout',
      steps: [
        {
          anchor: 'my-payroll-payment-collection.filters.create',
          title: 'Open request form',
          text: 'Click **Add Early Payout Request** (or arrive pre-filled from **My Advances**).',
          permission: 'create',
        },
        {
          anchor: 'my-payroll-payment-collection.create.field.payroll_run',
          title: 'Pick payroll run & submit draft',
          text: 'Select the approved payroll run, explain the reason, and submit the form to inspect the details page.',
          result: 'Request is created and ready for submission.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'My Early Payouts',
      caption: 'Self-service early payout requests filtered by payroll run and status.',
    },
  ],
  related: [
    'my-payroll-payment-collection/detail',
    'my-advances',
    'employee-payroll-payment-collection-request',
  ],
})
