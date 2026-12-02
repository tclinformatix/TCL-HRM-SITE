import { defineGuide } from '../../schema.js'

/**
 * Employee Encashment Details — src/app/(admin)/leave-management/employee-encashment/[id]/
 */
export default defineGuide({
  key: 'hr-encashment/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Leave Management',
  title: 'Employee Encashment Details',
  route: '/leave-management/employee-encashment/{request}',
  entry: {
    row: 'hr-encashment.list',
    route: '/leave-management/employee-encashment',
  },
  summary:
    'HR view of a single leave encashment request: employee profile, days requested, payout amount, signatory approval flow, remarks, and workflow or audit actions.',
  audience: 'HR administrators and approvers.',
  sections: [
    {
      title: 'Approvals, edits, and balance checks',
      body: 'Requests in **Draft** can be edited, submitted, or cancelled from the header. Upon final approval, the system verifies the employee’s earned leave balance again before deducting days and recording the payout.',
    },
  ],
  actions: [
    {
      anchor: 'hr-encashment/detail.header',
      label: 'Header',
      does: 'Shows request number, employee subtitle, status, signatory tracker, and **Edit**, **Submit**, **Cancel**, **Approve/Reject**, or **History** controls.',
    },
    {
      anchor: 'hr-encashment/detail.stats',
      label: 'Summary KPI strip',
      does: 'Displays days requested, total encashed payout, origin (HR Initiated vs Self-Service), and current status.',
    },
    {
      anchor: 'hr-encashment/detail.request',
      label: 'Request Information',
      does: 'Shows request ID, days requested, payout amount, origin, creation date, and last updated date.',
    },
    {
      anchor: 'hr-encashment/detail.profile',
      label: 'Employee Information',
      does: 'Displays employee ID, full name, department, designation, and employment status.',
    },
    {
      anchor: 'hr-encashment/detail.comments',
      label: 'Remarks & Comments',
      does: 'Displays HR notes or employee justification provided for the encashment.',
    },
    {
      anchor: 'hr-encashment/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the requested days or remarks on an editable encashment request.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'hr-encashment/detail.edit.field.number_of_days_requested',
      group: 'Edit Encashment Request',
      label: 'Days Requested',
      required: true,
      meaning: 'Updated whole number of earned leave days requested (must be at least 1 and within policy limits).',
    },
    {
      anchor: 'hr-encashment/detail.edit.field.employee_comments',
      group: 'Edit Encashment Request',
      label: 'Comments / Notes',
      meaning: 'Updated optional remarks or justification (up to 500 characters).',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Employee Encashment Details',
      caption: 'Employee info, encashed days and payout, approval progress, and workflow actions.',
    },
  ],
  mask: [
    'hr-encashment/detail.stats',
    'hr-encashment/detail.request',
    'hr-encashment/detail.profile',
  ],
  related: ['hr-encashment', 'employee-encashment/detail', 'leave-balance'],
})
