import { defineGuide } from '../../schema.js'

/**
 * Salary Deduction Types — src/app/(admin)/salary/salary-deduction-type/
 */
export default defineGuide({
  key: 'salary-deduction-type',
  version: 1,
  updated: '2026-12-01',
  module: 'Salary',
  title: 'Salary Deduction Types',
  route: '/salary/salary-deduction-type',
  summary:
    'Define statutory, tax, insurance, loan, advance, or voluntary payroll deductions with fixed or percentage rates and optional monthly caps.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'Categories and calculation modes',
      body: 'Group each deduction under a category (such as **Statutory**, **Tax**, or **Insurance**) and choose whether it deducts a **Fixed Amount** or a **Percentage of Gross Salary**.',
    },
    {
      title: 'Monthly deduction caps',
      body: 'Set an optional **Maximum Deduction Cap** to prevent percentage-based deductions from exceeding a monthly ceiling. Leave it blank for uncapped deductions.',
    },
  ],
  actions: [
    {
      anchor: 'salary-deduction-type.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose deduction types are listed.',
    },
    {
      anchor: 'salary-deduction-type.filters.category',
      label: 'Category filter',
      does: 'Filters deduction types by statutory, tax, insurance, loan, advance, voluntary, or other category.',
    },
    {
      anchor: 'salary-deduction-type.filters.calculation_type',
      label: 'Calculation Type filter',
      does: 'Filters between Fixed Amount and Percentage of Gross Salary deductions.',
    },
    {
      anchor: 'salary-deduction-type.filters.is_mandatory',
      label: 'Mandatory filter',
      does: 'Filters mandatory vs optional deductions.',
    },
    {
      anchor: 'salary-deduction-type.filters.is_active',
      label: 'Status filter',
      does: 'Filters active vs inactive deduction types.',
    },
    {
      anchor: 'salary-deduction-type.filters.create',
      label: 'Create Deduction Type',
      does: 'Opens the form to define a new payroll deduction type.',
      permission: 'create',
    },
    {
      anchor: 'salary-deduction-type.filters.reset',
      label: 'Reset',
      does: 'Clears all active filters.',
    },
    {
      anchor: 'salary-deduction-type.list',
      label: 'Deduction types list',
      does: 'Displays code, deduction name, category, calculation type, default rate, max cap, and status. Click any row for a quick preview.',
    },
    {
      anchor: 'salary-deduction-type.list.search',
      label: 'Search',
      does: 'Searches deduction types by name or deduction code.',
    },
    {
      anchor: 'salary-deduction-type.create.submit',
      label: 'Create Deduction',
      does: 'Validates and saves the new deduction type.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-deduction-type',
      title: 'Create a deduction type',
      steps: [
        {
          anchor: 'salary-deduction-type.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'salary-deduction-type.create.submit',
          title: 'Configure rule and save',
          text: 'Choose company, deduction name, category, calculation type, default rate, and optional cap, then click **Create Deduction**.',
          result: 'The deduction type is ready to attach to salary structures or individual employees.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Salary Deduction Types',
      caption: 'Manage recurring payroll deductions with category, rate, and cap controls.',
    },
    {
      id: 'create',
      title: 'Create Salary Deduction Type',
      open: ['salary-deduction-type.filters.create'],
    },
  ],
  related: ['salary-allowance-type', 'salary-structures', 'employee-deductions'],
})
