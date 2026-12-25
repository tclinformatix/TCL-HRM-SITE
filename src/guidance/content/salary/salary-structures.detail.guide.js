import { defineGuide } from '../../schema.js'

/**
 * Salary Structure Details — src/app/(admin)/salary/salary-structures/[id]/
 */
export default defineGuide({
  key: 'salary-structures/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Salary',
  title: 'Salary Structure Details',
  route: '/salary/salary-structures/{structure}',
  entry: {
    row: 'salary-structures.list',
    route: '/salary/salary-structures',
  },
  summary:
    'Inspect full structure specifications, simulate gross-to-net breakdown, validate mandatory component compliance, manage attached allowances/deductions, and assign or remove employees.',
  audience: 'HR and Payroll administrators.',
  actions: [
    {
      anchor: 'salary-structures/detail.header',
      label: 'Header & Actions',
      does: 'Shows the structure name, grade, company, active status, primary **Salary Breakdown** simulator, and dropdown actions for **Edit**, **Validate**, **Compare**, **Clone**, **Delete**, and **Audit History**.',
    },
    {
      anchor: 'salary-structures/detail.components',
      label: 'Components & Adjustments',
      does: 'Displays configured allowances and deductions side by side with inline controls to add new components or remove existing ones.',
    },
    {
      anchor: 'salary-structures/detail.employees',
      label: 'Assigned Employees',
      does: 'Lists employees currently paid under this structure with status filtering, search, bulk removal, and **Assign Employees** controls.',
    },
    {
      anchor: 'salary-structures/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves edits to structure name, grade, pay basis, rate, and components.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Salary Structure Details',
      caption: 'Full compensation package details, components editor, and assigned employees table.',
    },
  ],
  related: ['salary-structures', 'salary-grade', 'employee-salary-structures'],
})
