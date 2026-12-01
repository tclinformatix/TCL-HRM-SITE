import { defineGuide } from '../../schema.js'

/**
 * Bonus Records — src/app/(admin)/salary/bonus-records/
 */
export default defineGuide({
  key: 'bonus-records',
  version: 1,
  updated: '2026-12-01',
  module: 'Salary',
  title: 'Bonus Records',
  route: '/salary/bonus-records',
  summary:
    'Award, bulk-upload, review, approve, reject, and track employee bonus disbursements tied to bonus types and pay periods.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'Automatic calculation with override',
      body: 'When creating or editing a bonus record, picking an **Employee** and **Bonus Type** automatically computes the suggested bonus from their active salary structure and displays a breakdown. You may keep or override the final **Awarded Bonus Amount**.',
    },
    {
      title: 'Multi-select approval and bulk upload',
      body: 'Use **Multi-Select** above the table to bulk approve or reject multiple **Pending** bonus records at once, or use **Bulk** in the toolbar to upload Excel/CSV/JSON bonus sheets and inspect import history.',
    },
  ],
  actions: [
    {
      anchor: 'bonus-records.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose bonus records are listed.',
    },
    {
      anchor: 'bonus-records.filters.employee',
      label: 'Employee filter',
      does: 'Filters bonus records for a specific employee.',
    },
    {
      anchor: 'bonus-records.filters.bonus_type',
      label: 'Bonus Type filter',
      does: 'Filters bonus records by bonus scheme.',
    },
    {
      anchor: 'bonus-records.filters.pay_period',
      label: 'Pay Period filter',
      does: 'Filters bonus records scheduled for a specific pay period.',
    },
    {
      anchor: 'bonus-records.filters.status',
      label: 'Status filter',
      does: 'Filters by Pending, Approved, Rejected, or Paid workflow state.',
    },
    {
      anchor: 'bonus-records.filters.bonus_date_from',
      label: 'Bonus Date From filter',
      does: 'Shows records with an effective bonus date on or after this date.',
    },
    {
      anchor: 'bonus-records.filters.bonus_date_to',
      label: 'Bonus Date To filter',
      does: 'Shows records with an effective bonus date on or before this date.',
    },
    {
      anchor: 'bonus-records.filters.create',
      label: 'Create Bonus Record',
      does: 'Opens the form to award a bonus to an employee with live salary-based calculation.',
      permission: 'create',
    },
    {
      anchor: 'bonus-records.filters.reset',
      label: 'Reset',
      does: 'Clears all active filter selections.',
    },
    {
      anchor: 'bonus-records.list.multi_select',
      label: 'Multi-Select',
      does: 'Enables row checkboxes on pending bonus records so you can bulk approve or bulk reject them.',
    },
    {
      anchor: 'bonus-records.list',
      label: 'Bonus records list',
      does: 'Displays employee, bonus type, pay period, awarded vs calculated amount, bonus date, and approval status. Click any row to open the details and workflow page.',
    },
    {
      anchor: 'bonus-records.list.search',
      label: 'Search',
      does: 'Searches bonus records by employee name or employee ID.',
    },
    {
      anchor: 'bonus-records.create.submit',
      label: 'Create Record',
      does: 'Validates and submits the new bonus record for approval.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-bonus-record',
      title: 'Award a bonus record',
      steps: [
        {
          anchor: 'bonus-records.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'bonus-records.create.submit',
          title: 'Select employee, bonus type, and pay period',
          text: 'Choose the company, employee, bonus type (reviewing the auto-calculated breakdown), pay period, bonus amount, and bonus date, then click **Create Record**.',
          result: 'The bonus record is created in Pending status and its details page opens.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Bonus Records',
      caption: 'Filter, bulk-upload, bulk-approve, and track employee bonus records.',
    },
    {
      id: 'create',
      title: 'Create Bonus Record',
      open: ['bonus-records.filters.create'],
    },
  ],
  related: ['bonus-records/detail', 'bonus-types', 'payroll-run-management'],
})
