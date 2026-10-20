import { defineGuide } from '../../schema.js'

/**
 * Regularization request details — src/app/(admin)/attendance/my-regularization-request/[id]/
 */
export default defineGuide({
  key: 'attendance-regularization-request/detail',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Regularization Request Details',
  route: '/attendance/my-regularization-request/{request}',
  entry: { row: 'attendance-regularization-request.list', route: '/attendance/my-regularization-request' },
  summary: 'One regularization request: the attendance as it is now, the changes you asked for and why, and, once reviewed, what was approved and by whom.',
  audience: 'All employees.',
  sections: [
    {
      title: 'What you can do here',
      body: 'The header buttons depend on the status. A **Draft** can be **Submitted**, edited or deleted. Once it is Pending, the header shows who has approved and who is yet to, and it can no longer be changed.',
    },
  ],
  actions: [
    {
      anchor: 'attendance-regularization-request/detail.header',
      label: 'Header',
      does: 'Shows the employee and date, and the buttons that apply now: **Submit**, **Edit**, **Delete**, history and the approval progress.',
    },
    {
      anchor: 'attendance-regularization-request/detail.employee_attendance',
      label: 'Employee & Current Attendance',
      does: 'Who the request is for and the day’s attendance as recorded now: status, check-in and check-out and their locations.',
    },
    {
      anchor: 'attendance-regularization-request/detail.requested_changes',
      label: 'Requested Changes',
      does: 'The status, leave type or times you asked for, the approval status and your reason.',
    },
    {
      anchor: 'attendance-regularization-request/detail.approval',
      label: 'Approval & Review Details',
      does: 'Appears once a reviewer has acted: the status and times that were approved, who reviewed and when, and their comments. These can differ from what you asked for.',
    },
    {
      anchor: 'attendance-regularization-request/detail.edit.submit',
      label: 'Save Changes (edit form)',
      does: 'Saves changes to a draft request.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'attendance-regularization-request/detail.edit.field.requested_status',
      group: 'Edit Regularization Request',
      label: 'Requested Status',
      required: true,
      meaning: 'The status the day should have.',
    },
    {
      anchor: 'attendance-regularization-request/detail.edit.field.check_in_time',
      group: 'Edit Regularization Request',
      label: 'Requested Check-in Time',
      meaning: 'When you arrived.',
    },
    {
      anchor: 'attendance-regularization-request/detail.edit.field.check_out_time',
      group: 'Edit Regularization Request',
      label: 'Requested Check-out Time',
      meaning: 'When you left. Must be after the check-in time.',
    },
    {
      anchor: 'attendance-regularization-request/detail.edit.field.reason',
      group: 'Edit Regularization Request',
      label: 'Reason',
      required: true,
      meaning: 'Why the record is wrong.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'A regularization request',
      caption: 'Current attendance, requested changes and the decision.',
    },
  ],
  mask: [
    'attendance-regularization-request/detail.employee_attendance',
  ],
  faqs: [
    {
      q: 'Why is the approved time different from what I asked for?',
      a: 'The reviewer may change the status and times before approving. Their comments are shown beside the approval.',
    },
  ],
  related: ['attendance-regularization-request', 'attendance-regularization'],
})
