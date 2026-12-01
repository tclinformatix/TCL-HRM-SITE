import { defineGuide } from '../../schema.js'

/**
 * Salary Grades — src/app/(admin)/salary/salary-grades/
 */
export default defineGuide({
  key: 'salary-grade',
  version: 1,
  updated: '2026-12-01',
  module: 'Salary',
  title: 'Salary Grades',
  route: '/salary/salary-grades',
  summary:
    'Define company pay bands with minimum and maximum salary boundaries. Salary structures link to a grade so compensation packages stay within approved ranges.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'Pay bands and validation',
      body: 'Each grade sets a **Minimum Salary** and **Maximum Salary** for a company. Maximum salary must be greater than or equal to minimum salary, and each grade receives an auto-generated code.',
    },
    {
      title: 'Cloning and status',
      body: 'Use **Clone** on any row to duplicate an existing grade quickly, or switch **Active Grade** off to hide retired pay bands from new structure assignments without losing historical data.',
    },
  ],
  actions: [
    {
      anchor: 'salary-grade.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose salary grades are displayed.',
    },
    {
      anchor: 'salary-grade.filters.is_active',
      label: 'Status filter',
      does: 'Filters active vs inactive salary grades.',
    },
    {
      anchor: 'salary-grade.filters.min_salary',
      label: 'Min Salary filter',
      does: 'Filters grades whose minimum salary is at least the entered amount.',
    },
    {
      anchor: 'salary-grade.filters.max_salary',
      label: 'Max Salary filter',
      does: 'Filters grades whose maximum salary is at most the entered amount.',
    },
    {
      anchor: 'salary-grade.filters.create',
      label: 'Create Salary Grade',
      does: 'Opens the form to create a new pay grade for the selected company.',
      permission: 'create',
    },
    {
      anchor: 'salary-grade.filters.reset',
      label: 'Reset',
      does: 'Clears all active filter criteria.',
    },
    {
      anchor: 'salary-grade.list',
      label: 'Salary grades list',
      does: 'Displays configured grades with code, name, salary range, and status. Click any row to preview its full specifications.',
    },
    {
      anchor: 'salary-grade.list.search',
      label: 'Search',
      does: 'Searches salary grades by grade name or grade code.',
    },
    {
      anchor: 'salary-grade.create.submit',
      label: 'Create Salary Grade (submit)',
      does: 'Validates the salary range and saves the new grade.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-salary-grade',
      title: 'Create a salary grade',
      steps: [
        {
          anchor: 'salary-grade.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'salary-grade.create.submit',
          title: 'Enter range and save',
          text: 'Select the company, enter the grade name, minimum salary, and maximum salary, then click **Create Salary Grade**.',
          result: 'The new grade appears in the list with a system-generated grade code.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Salary Grades',
      caption: 'Filter, preview, clone, and manage company pay bands.',
    },
    {
      id: 'create',
      title: 'Create Salary Grade',
      open: ['salary-grade.filters.create'],
    },
  ],
  related: ['salary-structures', 'salary-allowance-type', 'salary-deduction-type'],
})
