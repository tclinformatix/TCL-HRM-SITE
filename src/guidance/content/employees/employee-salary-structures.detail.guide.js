import { defineGuide } from '../../schema.js'

/**
 * Salary structure assignment — src/app/(admin)/employees/employee-salary-structures/[id]/
 */
export default defineGuide({
  key: 'employee-salary-structures/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Salary Structure Details',
  route: '/employees/employee-salary-structures/{assignment}',
  entry: { row: 'employee-salary-structures.list', route: '/employees/employee-salary-structures' },
  summary:
    'One employee’s salary assignment: who it is for, the structure and dates, and the monthly figures it produces.',
  audience: 'HR and payroll administrators.',
  sections: [
    {
      title: 'Changing it',
      body: 'Use the edit button in the header to change the structure, the dates, the custom salary or the remarks. Edits and deletions wait for the “Employee Onboarding” signatories; a notice on this page shows what is pending. The employee cannot be changed; to pay someone else, assign a structure to them instead.',
    },
    {
      title: 'Where the figures come from',
      body: '**Monthly Base Salary**, **Gross Salary**, **Total Allowances**, **Total Deductions** and **Net Salary** are worked out from the structure and the custom salary. They are for checking; change the structure or the custom values to change them.',
    },
  ],
  actions: [
    {
      anchor: 'employee-salary-structures/detail.header',
      label: 'Header',
      does: 'Shows the employee and structure. It has the **Edit**, history and delete buttons you are allowed to use.',
    },
    {
      anchor: 'employee-salary-structures/detail.employee_profile',
      label: 'Employee Profile',
      does: 'Name, ID, company, department and designation of the employee.',
    },
    {
      anchor: 'employee-salary-structures/detail.structure_assignment_specifications',
      label: 'Structure & Assignment Specifications',
      does: 'Whether the assignment is active, the structure and salary grade, the default and custom pay, and the effective dates.',
    },
    {
      anchor: 'employee-salary-structures/detail.salary_breakdown_financial_components',
      label: 'Salary Breakdown & Financial Components',
      does: 'The monthly base, gross and net pay, with the allowances and deductions that make them up.',
    },
    {
      anchor: 'employee-salary-structures/detail.remarks_audit_information',
      label: 'Remarks & Audit Information',
      does: 'The note on the assignment, its supporting document, and when it was created and last changed.',
    },
  ],
  screens: [
    { id: 'detail', title: 'A salary structure assignment', caption: 'Who is paid under which structure, and the figures it produces.' },
  ],
  mask: [
    'employee-salary-structures/detail.employee_profile',
    'employee-salary-structures/detail.salary_breakdown_financial_components',
  ],
  faqs: [
    {
      q: 'The net salary looks wrong.',
      a: 'It follows the structure’s allowances and deductions plus any custom salary. Check those in **Salary Structures**, and the employee’s own **Employee Benefits** and **Employee Deductions**.',
    },
  ],
  related: ['employee-salary-structures', 'onboarding-requests', 'salary-structures'],
})
