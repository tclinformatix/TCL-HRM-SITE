import { defineGuide } from '../../schema.js'

/**
 * Employee Benefit details — src/app/(admin)/employees/employee-benefits/[id]/
 */
export default defineGuide({
  key: 'employee-allowances/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Benefit Details',
  route: '/employees/employee-benefits/{benefit}',
  entry: { row: 'employee-allowances.list', route: '/employees/employee-benefits' },
  summary: 'One benefit given to one employee: who receives it, what it is and the amount, and the dates it applies.',
  audience: 'HR and payroll administrators.',
  sections: [
    {
      title: 'Changing it',
      body: 'Use the edit button in the header to change the benefit type, amount, dates, active switch or remarks. The employee cannot be changed; add a new benefit for someone else.',
    },
  ],
  actions: [
    {
      anchor: 'employee-allowances/detail.header',
      label: 'Header',
      does: 'Shows the benefit and employee. It has the **Edit**, history and delete buttons you are allowed to use.',
    },
    {
      anchor: 'employee-allowances/detail.employee_profile',
      label: 'Employee Profile',
      does: 'The employee’s name, ID, company, department and designation.',
    },
    {
      anchor: 'employee-allowances/detail.benefit_specifications',
      label: 'Benefit Specifications',
      does: 'The benefit type and the amount the employee receives.',
    },
    {
      anchor: 'employee-allowances/detail.validity_timeline',
      label: 'Validity & Timeline',
      does: 'Whether the benefit is active, its start and end dates, and when it was created and changed.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'An employee benefit',
      caption: 'Who receives the benefit, the amount and the dates.',
    },
  ],
  mask: ['employee-allowances/detail.employee_profile'],
  faqs: [
    {
      q: 'How do I stop a benefit?',
      a: 'Edit it and switch **Is Active** off, or set an **Effective To** date.',
    },
  ],
  related: ['employee-allowances', 'salary-allowance-type'],
})
