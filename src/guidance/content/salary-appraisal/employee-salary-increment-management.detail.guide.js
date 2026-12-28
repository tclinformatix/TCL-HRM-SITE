import { defineGuide } from '../../schema.js'

/**
 * Employee Salary Increment Details — src/app/(admin)/salary-appraisal/employee-salary-increment-management/[id]/
 */
export default defineGuide({
  key: 'employee-salary-increment-management/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'Employee Salary Increment Details',
  route: '/salary-appraisal/employee-salary-increment-management/{increment}',
  entry: {
    row: 'employee-salary-increment-management.list',
    route: '/salary-appraisal/employee-salary-increment-management',
  },
  summary:
    'Complete HR view of a salary increment request: KPI salary strip, employee profile, lifecycle timeline, signatory approvals, assignment progression comparison, and draft/audit actions.',
  audience: 'HR administrators and approvers.',
  actions: [
    {
      anchor: 'employee-salary-increment-management/detail.header',
      label: 'Header & Actions',
      does: 'Displays employee name, salary delta summary, signatory approval controls, **Submit**, and an **Actions** menu with **Edit**, **Delete**, and **Record Audit History**. Submit, Edit, and Delete are available only while the request is a draft.',
    },
    {
      anchor: 'employee-salary-increment-management/detail.stats',
      label: 'Summary KPI strip',
      does: 'Highlights current base salary, increment rate, final proposed salary, and current workflow status.',
    },
    {
      anchor: 'employee-salary-increment-management/detail.profile',
      label: 'Employee Profile',
      does: 'Shows employee full name, ID, current department, designation, and employment status.',
    },
    {
      anchor: 'employee-salary-increment-management/detail.timeline',
      label: 'Timeline & Lifecycle Status',
      does: 'Shows request status, payroll application status, effective start/end dates, HR origin flag, and remarks.',
    },
    {
      anchor: 'employee-salary-increment-management/detail.breakdown',
      label: 'Salary Appraisal Breakdown',
      does: 'Displays current base salary, increment rate, increment amount, and proposed final salary.',
    },
    {
      anchor: 'employee-salary-increment-management/detail.comparison',
      label: 'Assignment Progression Comparison',
      does: 'Compares current vs proposed designation, salary structure, working location, and department side by side.',
    },
    {
      anchor: 'employee-salary-increment-management/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves edits made to a draft salary increment request.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Employee Salary Increment Details',
      caption: 'KPI summary strip, profile, lifecycle status, breakdown, and assignment comparison.',
    },
  ],
  mask: ['employee-salary-increment-management/detail.profile'],
  related: [
    'employee-salary-increment-management',
    'employee-salary-increment-request',
    'hr-salary-appraisal',
  ],
})
