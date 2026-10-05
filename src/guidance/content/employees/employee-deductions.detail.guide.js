import { defineGuide } from '../../schema.js'

/**
 * Employee Deduction details — src/app/(admin)/employees/employee-deductions/[id]/
 */
export default defineGuide({
  key: 'employee-deductions/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Deduction Details',
  route: '/employees/employee-deductions/{deduction}',
  entry: { row: 'employee-deductions.list', route: '/employees/employee-deductions' },
  summary: 'One deduction taken from one employee: who it applies to, what it is and the amount, and the dates it applies.',
  audience: 'HR and payroll administrators.',
  sections: [
    {
      title: 'Changing it',
      body: 'Use the edit button in the header to change the deduction type, amount, dates, active switch or remarks. The employee cannot be changed; add a new deduction for someone else.',
    },
  ],
  actions: [
    {
      anchor: 'employee-deductions/detail.header',
      label: 'Header',
      does: 'Shows the deduction and employee. It has the **Edit**, history and delete buttons you are allowed to use.',
    },
    {
      anchor: 'employee-deductions/detail.employee_profile',
      label: 'Employee Profile',
      does: 'The employee’s name, ID, company, department and designation.',
    },
    {
      anchor: 'employee-deductions/detail.deduction_specifications',
      label: 'Deduction Specifications',
      does: 'The deduction type and the amount taken.',
    },
    {
      anchor: 'employee-deductions/detail.validity_timeline',
      label: 'Validity & Timeline',
      does: 'Whether the deduction is active, its start and end dates, and when it was created and changed.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'An employee deduction',
      caption: 'Who it is taken from, the amount and the dates.',
    },
  ],
  mask: ['employee-deductions/detail.employee_profile'],
  faqs: [
    {
      q: 'How do I stop a deduction?',
      a: 'Edit it and switch **Active Status** off, or set an **Effective To** date.',
    },
  ],
  related: ['employee-deductions', 'salary-deduction-type'],
})
