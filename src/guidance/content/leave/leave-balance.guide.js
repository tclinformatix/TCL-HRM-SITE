import { defineGuide } from '../../schema.js'

/**
 * Leave Balance — src/app/(admin)/leave-management/leave-balance/
 */
export default defineGuide({
  key: 'leave-balance',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'Leave Balance',
  route: '/leave-management/leave-balance',
  summary: 'A leave balance is one employee’s account for one leave type in one year: the days they get, the days carried in from last year, the days used and the days left. Balances open by themselves when an employee first applies, so this page is mostly for checking them, correcting them and carrying unused days into the new year.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'How a balance adds up',
      body: 'For a standard leave type: **days left = Days Per Year + days carried forward − days used**. Special leave ignores any carry-forward. For earned leave the balance is not worked out this way: it grows with attendance and falls with leave taken and encashment, so edit its used days with care.',
    },
    {
      title: 'One row per year',
      body: 'Balances are kept for each year separately and are never pooled. A leave that runs over New Year is charged to each year for the days that fall in it, and each year must cover its own part.',
    },
    {
      title: 'Carry forward',
      body: 'At 11:59 PM on 31 December, the policy’s **Carry Forward (%)** of each employee’s unused days (available less pending, rounded to the nearest whole day) moves into next year automatically. You can also do it for one employee from the row, or for everyone with **Bulk Carry Forward**. Running it again is safe: it recalculates the carried amount and never touches days already used next year. Earned leave is not carried by this tool; the daily accrual does it.',
    },
  ],
  actions: [
    {
      anchor: 'leave-balance.filters.company',
      label: 'Company filter',
      does: 'Chooses the company whose balances are listed.',
    },
    {
      anchor: 'leave-balance.filters.year',
      label: 'Year filter',
      does: 'Shows only balances of one year. The year you pick here is pre-filled in **Bulk Carry Forward**.',
    },
    {
      anchor: 'leave-balance.filters.policy',
      label: 'Leave Policy filter',
      does: 'Shows only balances of one leave type.',
    },
    {
      anchor: 'leave-balance.filters.employee',
      label: 'Employee filter',
      does: 'Shows only one employee’s balances.',
    },
    {
      anchor: 'leave-balance.filters.create',
      label: 'Create Leave Balance',
      does: 'Opens the form to open a balance for an employee by hand. After saving it opens the new balance’s details.',
      permission: 'create',
    },
    {
      anchor: 'leave-balance.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'leave-balance.filters.more',
      label: 'More Actions',
      does: 'Opens the drawer with **Bulk Carry Forward** and the audit history.',
    },
    {
      anchor: 'leave-balance.filters.bulk_carry_forward',
      label: 'Bulk Carry Forward',
      does: 'Opens the form that carries every employee’s unused days of one year into the next. Only shown if you may update balances.',
      permission: 'update',
    },
    {
      anchor: 'leave-balance.list',
      label: 'Leave balances list',
      does: 'One row per employee, leave type and year with Total Balance, Used, Carry Forward and Available Balance. Click a row to open it. The row action **Carry Forward** carries that one balance into next year.',
    },
    {
      anchor: 'leave-balance.list.search',
      label: 'Search',
      does: 'Finds balances by employee ID, date or year.',
    },
    {
      anchor: 'leave-balance.create.submit',
      label: 'Create Balance',
      does: 'Saves the balance. One balance can exist per employee, leave type and year.',
      permission: 'create',
    },
    {
      anchor: 'leave-balance.carry.submit',
      label: 'Execute Carry Forward',
      does: 'Carries the unused days of the chosen year into the following year for every eligible employee and shows a summary.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'leave-balance.create.field.company',
      group: 'Create Leave Balance',
      label: 'Company',
      required: true,
      meaning: 'The company the employee and leave type belong to.',
    },
    {
      anchor: 'leave-balance.create.field.employee',
      group: 'Create Leave Balance',
      label: 'Employee',
      required: true,
      meaning: 'The person the balance is for.',
    },
    {
      anchor: 'leave-balance.create.field.leave_policy',
      group: 'Create Leave Balance',
      label: 'Leave Policy',
      required: true,
      meaning: 'The leave type the balance is for.',
    },
    {
      anchor: 'leave-balance.create.field.year',
      group: 'Create Leave Balance',
      label: 'Year',
      required: true,
      meaning: 'The calendar year the balance covers.',
      rules: 'An employee has one balance per leave type and year.',
    },
    {
      anchor: 'leave-balance.create.field.total_used_days',
      group: 'Create Leave Balance',
      label: 'Total Used Days',
      meaning: 'Days already taken this year, for example leave taken before Nexora was used. Leave at 0 for a fresh balance.',
      format: 'Whole number, 0 or more.',
      example: '3',
    },
    {
      anchor: 'leave-balance.create.field.carry_forward_balance',
      group: 'Create Leave Balance',
      label: 'Carry Forward Balance (Days)',
      meaning: 'Days brought in from the previous year. They are added to the year’s entitlement.',
      format: 'Whole number, 0 or more.',
      example: '2',
    },
    {
      anchor: 'leave-balance.carry.field.company',
      group: 'Bulk Carry Forward',
      label: 'Company',
      required: true,
      meaning: 'The company whose employees are carried forward.',
    },
    {
      anchor: 'leave-balance.carry.field.year',
      group: 'Bulk Carry Forward',
      label: 'Carry Forward From Year',
      required: true,
      meaning: 'The year whose unused days are carried. They land in the following year: choosing 2026 fills the carry-forward of 2027.',
      rules: 'Applies to active, non-earned leave types and active employees who joined by that year. Missing balance rows are created. Each employee carries the policy’s Carry Forward (%) of their unused days.',
    },
  ],
  flows: [
    {
      id: 'bulk-carry',
      title: 'Carry unused leave into the new year',
      summary: 'Do this once the year has ended, for the year that ended.',
      steps: [
        {
          anchor: 'leave-balance.filters.company',
          title: 'Choose the company',
          text: 'Pick the company in **Company**.',
        },
        {
          anchor: 'leave-balance.filters.more',
          title: 'Open More Actions',
          text: 'Click **More Actions**.',
          next: 'click',
        },
        {
          anchor: 'leave-balance.filters.bulk_carry_forward',
          title: 'Open the form',
          text: 'Click **Bulk Carry Forward**.',
          next: 'click',
        },
        {
          anchor: 'leave-balance.carry.field.year',
          title: 'Choose the year',
          text: 'Choose the year that has ended in **Carry Forward From Year**.',
        },
        {
          anchor: 'leave-balance.carry.submit',
          title: 'Run it',
          text: 'Click **Execute Carry Forward**.',
          result: 'Each employee’s unused days, up to the policy limit, appear as carry forward in the next year.',
        },
      ],
    },
    {
      id: 'create-balance',
      title: 'Open a balance for an employee by hand',
      steps: [
        {
          anchor: 'leave-balance.filters.create',
          title: 'Open the form',
          text: 'Choose the company, then click **Create Leave Balance**.',
          next: 'click',
        },
        {
          anchor: 'leave-balance.create.field.employee',
          title: 'Choose who and what',
          text: 'Pick the **Employee**, the **Leave Policy** and the **Year**.',
        },
        {
          anchor: 'leave-balance.create.field.total_used_days',
          title: 'Enter opening figures',
          text: 'Enter **Total Used Days** and **Carry Forward Balance (Days)** if they are not zero.',
        },
        {
          anchor: 'leave-balance.create.submit',
          title: 'Save',
          text: 'Click **Create Balance**.',
          result: 'The balance’s details page opens.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Leave Balance',
      caption: 'Choose a company to see its balances.',
    },
    {
      id: 'create',
      title: 'Create Leave Balance',
      open: ['leave-balance.filters.create'],
    },
    {
      id: 'carry',
      title: 'Bulk Carry Forward',
      open: ['leave-balance.filters.more', 'leave-balance.filters.bulk_carry_forward'],
    },
  ],
  mask: ['leave-balance.list', 'leave-balance.create.field.employee'],
  faqs: [
    {
      q: 'Why does an employee have no balance row?',
      a: 'Balances are opened the first time the employee applies for that leave type in a year, or by **Bulk Carry Forward**. Create one by hand if you need it earlier.',
    },
    {
      q: 'I ran Bulk Carry Forward twice. Did it count twice?',
      a: 'No. It recalculates the carried amount from the year that ended, so a second run gives the same result and never resets days already used in the new year.',
    },
    {
      q: 'Why is earned leave not carried forward here?',
      a: 'Earned leave grows with attendance through a daily process that also rolls the balance over, so this tool leaves it alone.',
    },
    {
      q: 'Why is there no Delete?',
      a: 'Balances are a record of the days used and given back, so they cannot be deleted. Correct the figures by editing the balance from its details page.',
    },
    {
      q: 'The balance is wrong after a leave was cancelled. What now?',
      a: 'A cancelled or rejected approved leave returns exactly the days that were charged when it was approved. If the figures still look off, check the request’s details and the balance’s audit history before editing.',
    },
  ],
  related: ['leave-balance/detail', 'leave-policy', 'my-leave-requests', 'employee-encashment'],
})
