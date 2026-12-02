import { defineGuide } from '../../schema.js'

/**
 * My Encashment Request Details — src/app/(admin)/leave-management/my-encashment-requests/[id]/
 */
export default defineGuide({
  key: 'employee-encashment/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Leave Management',
  title: 'My Encashment Request Details',
  route: '/leave-management/my-encashment-requests/{request}',
  entry: {
    row: 'employee-encashment.list',
    route: '/leave-management/my-encashment-requests',
  },
  summary:
    'Detailed view of your leave encashment request: days requested, estimated or finalized payout, signatory approval status, employee info, remarks, and draft actions (Edit, Submit, Cancel).',
  audience: 'Employees.',
  sections: [
    {
      title: 'Submitting and editing drafts',
      body: 'New encashment requests begin as **Draft** so you can check the requested days and estimated payout before clicking **Submit**. You can **Edit** or **Cancel** while the request remains in Draft.',
    },
  ],
  actions: [
    {
      anchor: 'employee-encashment/detail.header',
      label: 'Header',
      does: 'Displays request number, request date, status badge, signatory approval tracker, and **Submit**, **Cancel**, and **Edit** buttons where allowed.',
    },
    {
      anchor: 'employee-encashment/detail.stats',
      label: 'Summary KPI strip',
      does: 'Highlights days requested, total encashed amount, origin (Self Request or HR Initiated), and current status.',
    },
    {
      anchor: 'employee-encashment/detail.request',
      label: 'Request Information',
      does: 'Shows request ID, days requested, total payout amount, request origin, creation date, and last update date.',
    },
    {
      anchor: 'employee-encashment/detail.profile',
      label: 'Employee Information',
      does: 'Shows your employee ID, full name, department, designation, and employment status.',
    },
    {
      anchor: 'employee-encashment/detail.comments',
      label: 'Employee Comments',
      does: 'Displays any justification or remarks submitted with the request.',
    },
    {
      anchor: 'employee-encashment/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the requested days or remarks on a Draft encashment request.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'employee-encashment/detail.edit.field.number_of_days_requested',
      group: 'Edit Encashment Request',
      label: 'Number of Days Requested',
      required: true,
      meaning: 'Whole number of earned leave days to encash (up to the policy’s encashable limit).',
    },
    {
      anchor: 'employee-encashment/detail.edit.field.employee_comments',
      group: 'Edit Encashment Request',
      label: 'Employee Remarks / Comments',
      meaning: 'Optional notes or justification (up to 500 characters).',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Encashment Request Details',
      caption: 'Encashment terms, payout amount, signatory flow, and draft workflow actions.',
    },
  ],
  mask: [
    'employee-encashment/detail.stats',
    'employee-encashment/detail.request',
    'employee-encashment/detail.profile',
  ],
  related: ['employee-encashment', 'hr-encashment', 'leave-balance'],
})
