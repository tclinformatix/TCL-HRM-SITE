import { defineGuide } from '../../schema.js'

/**
 * My Salary Increment Request Details — src/app/(admin)/salary-appraisal/employee-salary-increment-request/[id]/
 */
export default defineGuide({
  key: 'employee-salary-increment-request/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'My Salary Increment Request Details',
  route: '/salary-appraisal/employee-salary-increment-request/{request}',
  entry: {
    row: 'employee-salary-increment-request.list',
    route: '/salary-appraisal/employee-salary-increment-request',
  },
  summary:
    'Review your salary increment request’s financial breakdown, current vs proposed assignment comparison, signatory approval progress, and available draft actions.',
  audience: 'Employees.',
  actions: [
    {
      anchor: 'employee-salary-increment-request/detail.header',
      label: 'Header & Actions',
      does: 'Displays employee title, salary summary, status badge, signatory progress, and while the request is in Draft status, **Submit** with **Edit** and **Delete** under **Actions**.',
    },
    {
      anchor: 'employee-salary-increment-request/detail.employee',
      label: 'Employee Overview',
      does: 'Shows employee name, ID, current designation, and current department.',
    },
    {
      anchor: 'employee-salary-increment-request/detail.status',
      label: 'Request Information & Status',
      does: 'Shows request workflow status, origin (Self-Requested or Created by HR), payroll application state, and submission date.',
    },
    {
      anchor: 'employee-salary-increment-request/detail.financial',
      label: 'Increment & Financial Details',
      does: 'Shows current base salary, increment percentage, monthly adjustment amount, proposed final salary, effective dates, and rationale.',
    },
    {
      anchor: 'employee-salary-increment-request/detail.comparison',
      label: 'Assignment Comparison',
      does: 'Compares your current vs proposed designation, salary structure, working location, and department side by side.',
    },
    {
      anchor: 'employee-salary-increment-request/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves updates to a draft salary increment request.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Salary Increment Request Details',
      caption: 'Employee overview, status, financial details, and assignment comparison.',
    },
  ],
  mask: ['employee-salary-increment-request/detail.employee'],
  related: [
    'employee-salary-increment-request',
    'employee-salary-increment-management',
  ],
})
