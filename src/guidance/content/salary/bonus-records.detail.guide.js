import { defineGuide } from '../../schema.js'

/**
 * Bonus Record Details — src/app/(admin)/salary/bonus-records/[id]/
 */
export default defineGuide({
  key: 'bonus-records/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Salary',
  title: 'Bonus Record Details',
  route: '/salary/bonus-records/{bonus-record}',
  entry: {
    row: 'bonus-records.list',
    route: '/salary/bonus-records',
  },
  summary:
    'Review an employee’s bonus calculation, pay period schedule, and audit trail, and execute Approve, Reject, Mark as Paid, Edit, or Delete workflow actions.',
  audience: 'HR and Payroll administrators.',
  actions: [
    {
      anchor: 'bonus-records/detail.header',
      label: 'Header & Workflow Actions',
      does: 'Displays employee name, bonus type, current workflow status, and context-sensitive actions (**Approve**, **Reject**, **Mark as Paid**, **Edit**, **Delete**, and **Audit History**).',
    },
    {
      anchor: 'bonus-records/detail.stats',
      label: 'Summary KPI strip',
      does: 'Highlights Awarded Bonus Amount, System Calculated Amount, Record Status, and Effective Bonus Date at a glance.',
    },
    {
      anchor: 'bonus-records/detail.edit.submit',
      label: 'Update Record',
      does: 'Saves updates to bonus type, pay period, awarded amount, bonus date, or remarks on editable records.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Bonus Record Details',
      caption: 'Bonus breakdown, pay period schedule, approval lifecycle, and disbursement actions.',
    },
  ],
  related: ['bonus-records', 'bonus-types', 'payroll-disbursement'],
})
