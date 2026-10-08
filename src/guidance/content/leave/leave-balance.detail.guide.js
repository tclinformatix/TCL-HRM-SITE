import { defineGuide } from '../../schema.js'

/**
 * Leave Balance details — src/app/(admin)/leave-management/leave-balance/[id]/
 */
export default defineGuide({
  key: 'leave-balance/detail',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'Leave Balance Details',
  route: '/leave-management/leave-balance/{balance}',
  entry: { row: 'leave-balance.list', route: '/leave-management/leave-balance' },
  summary: 'One employee’s account for one leave type in one year: what the policy gives, what was carried in, what has been used and what is left, with the leave requests that drew on it.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Changing the figures',
      body: 'Use **Edit** in the header’s Actions menu to change **Total Used Days** or **Carry Forward Balance**. Available balance is worked out again when you save. The employee, leave type and year cannot be changed. Balances cannot be deleted.',
    },
  ],
  actions: [
    {
      anchor: 'leave-balance/detail.header',
      label: 'Header',
      does: 'Shows the employee and the balance. Its **Actions** menu holds **Edit**, **Record Audit History** and **Carry Forward**, which carries this balance’s unused days into next year.',
    },
    {
      anchor: 'leave-balance/detail.overview',
      label: 'Employee & Policy Overview',
      does: 'The employee’s name, ID, designation and department, the leave policy and its status, the year and the policy’s Max Carry Forward.',
    },
    {
      anchor: 'leave-balance/detail.metrics',
      label: 'Leave Balance Metrics',
      does: 'The annual entitlement, days carried from last year, days used and the available balance, plus when the balance was created and last changed.',
    },
    {
      anchor: 'leave-balance/detail.leaves_taken',
      label: 'Leaves Taken',
      does: 'The approved and pending leave requests that draw on this balance, with the number of approved and pending days in this year.',
    },
    {
      anchor: 'leave-balance/detail.edit.submit',
      label: 'Update Balance',
      does: 'Saves the changed figures and works out the available balance again.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'leave-balance/detail.edit.field.total_used_days',
      group: 'Edit Leave Balance',
      label: 'Total Used Days',
      required: true,
      meaning: 'Days already taken in the year. Approved leave updates this by itself; change it by hand only to correct a mistake.',
      format: 'Whole number, 0 or more.',
    },
    {
      anchor: 'leave-balance/detail.edit.field.carry_forward_balance',
      group: 'Edit Leave Balance',
      label: 'Carry Forward Balance (Days)',
      required: true,
      meaning: 'Days brought in from the previous year. Special leave ignores it.',
      format: 'Whole number, 0 or more.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'A leave balance',
      caption: 'The account, and the leave drawing on it.',
    },
  ],
  mask: [
    'leave-balance/detail.overview',
    'leave-balance/detail.metrics',
    'leave-balance/detail.leaves_taken',
  ],
  faqs: [
    {
      q: 'Why is Edit missing?',
      a: 'You do not have the update permission for leave balances.',
    },
    {
      q: 'Why do approved days differ from Total Used Days?',
      a: 'Total Used Days counts approved leave charged to this year. A leave that runs across New Year is charged to each year for its own days, so the request’s full length can be larger than what this year shows.',
    },
  ],
  related: ['leave-balance', 'my-leave-requests'],
})
