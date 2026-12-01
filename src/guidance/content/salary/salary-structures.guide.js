import { defineGuide } from '../../schema.js'

/**
 * Salary Structures — src/app/(admin)/salary/salary-structures/
 */
export default defineGuide({
  key: 'salary-structures',
  version: 1,
  updated: '2026-12-01',
  module: 'Salary',
  title: 'Salary Structures',
  route: '/salary/salary-structures',
  summary:
    'Combine a salary grade, base monthly salary or hourly rate, allowances, and deductions into reusable compensation packages that can be simulated, validated, compared, and assigned to employees.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'Building a structure',
      body: 'Link each structure to a **Salary Grade**, pick **Base Salary (Monthly)** or **Hourly Rate**, and attach applicable allowances and deductions. All three lookups load automatically for the chosen company.',
    },
    {
      title: 'Analytics, validation, and comparison',
      body: 'Use **Show Analytics** to view company-wide average gross/net pay and headcount coverage, **Compare Structures** to inspect up to four packages side by side, and row actions for **Salary Breakdown** simulation or **Validate Structure** checks.',
    },
  ],
  actions: [
    {
      anchor: 'salary-structures.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose salary structures are listed.',
    },
    {
      anchor: 'salary-structures.filters.salary_grade',
      label: 'Salary Grade filter',
      does: 'Filters structures linked to a specific salary grade.',
    },
    {
      anchor: 'salary-structures.filters.salary_type',
      label: 'Salary Type filter',
      does: 'Filters between Base Salary (Monthly) and Hourly Rate structures.',
    },
    {
      anchor: 'salary-structures.filters.is_active',
      label: 'Status filter',
      does: 'Filters active vs inactive salary structures.',
    },
    {
      anchor: 'salary-structures.filters.analytics',
      label: 'Show Analytics',
      does: 'Expands summary KPIs showing total/active structures, covered employees, and average gross and net salary.',
    },
    {
      anchor: 'salary-structures.filters.compare',
      label: 'Compare Structures',
      does: 'Opens a side-by-side matrix comparing 2 to 4 salary structures with optional base salary simulation.',
    },
    {
      anchor: 'salary-structures.filters.create',
      label: 'Create Salary Structure',
      does: 'Opens the form to build a new compensation structure.',
      permission: 'create',
    },
    {
      anchor: 'salary-structures.filters.reset',
      label: 'Reset',
      does: 'Clears all active filter selections.',
    },
    {
      anchor: 'salary-structures.list',
      label: 'Salary structures list',
      does: 'Displays structure name, grade, pay type, rate/base, allowance & deduction counts, assigned employees, and status. Click any row to manage components and assigned employees.',
    },
    {
      anchor: 'salary-structures.create.submit',
      label: 'Create Structure',
      does: 'Validates and creates the new salary structure, then opens its details page.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-salary-structure',
      title: 'Create a salary structure',
      steps: [
        {
          anchor: 'salary-structures.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'salary-structures.create.submit',
          title: 'Define pay basis and components',
          text: 'Select the company and salary grade, enter the base salary or hourly rate, choose applicable allowances and deductions, and click **Create Structure**.',
          result: 'The structure is created and its details page opens for validation and employee assignment.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Salary Structures',
      caption: 'Filter, analyze, compare, and manage company compensation structures.',
    },
    {
      id: 'create',
      title: 'Create Salary Structure',
      open: ['salary-structures.filters.create'],
    },
  ],
  related: ['salary-structures/detail', 'salary-grade', 'salary-allowance-type', 'salary-deduction-type'],
})
