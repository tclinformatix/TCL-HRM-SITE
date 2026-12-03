import { defineGuide } from '../../schema.js'

/**
 * Emergency Request Details — src/app/(admin)/salary/emergency-advance-payouts/[id]/
 */
export default defineGuide({
  key: 'emergency-advance-payout/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Emergency Request Details',
  route: '/salary/emergency-advance-payouts/{record}',
  entry: {
    row: 'emergency-advance-payout.list',
    route: '/salary/emergency-advance-payouts',
  },
  summary: 'Guided resolution console for a single emergency request: server-driven stepper, one-click next step (Pay from Payroll, Raise Advance, Submit, or Disburse), linked payroll snapshot, and full activity timeline.',
  audience: 'HR, Payroll, and Finance administrators.',
  actions: [
    {
      anchor: 'emergency-advance-payout/detail.header',
      label: 'Header actions',
      does: 'Provides **Edit** (when unresolved), **Delete** (when permitted), and **Audit History** controls.',
    },
    {
      anchor: 'emergency-advance-payout/detail.resolution',
      label: 'Resolution stepper & Next Step',
      does: 'Shows live resolution progress and presents the exact action button needed right now based on payroll state and permissions.',
      permission: 'resolve',
    },
    {
      anchor: 'emergency-advance-payout/detail.activity',
      label: 'Activity timeline',
      does: 'Chronological audit trail of intake, payroll/advance resolution steps, and vouchers.',
    },
  ],
  flows: [
    {
      id: 'resolve-emergency-request',
      title: 'Resolve an emergency payout request',
      steps: [
        {
          anchor: 'emergency-advance-payout/detail.resolution',
          title: 'Follow the Next Step button',
          text: 'Review the route badge and click the highlighted Next Step button (**Pay from payroll** or **Raise salary advance** -> **Disburse advance**).',
          permission: 'resolve',
          result: 'Money moves strictly through posted payroll disbursement or a tracked salary advance voucher.',
        },
        {
          anchor: 'emergency-advance-payout/detail.activity',
          title: 'Verify resolution timeline',
          text: 'Confirm the recorded timeline events show Resolved status and voucher/advance references.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Emergency Request Details',
      caption: 'Server-driven resolution stepper, payroll state card, and chronological timeline.',
    },
  ],
  related: [
    'emergency-advance-payout',
    'salary-advance-management',
    'salary-advance-management/detail',
  ],
})
