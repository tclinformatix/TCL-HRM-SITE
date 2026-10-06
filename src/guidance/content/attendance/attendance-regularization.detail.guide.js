import { defineGuide } from '../../schema.js'

/**
 * Employee regularization details — src/app/(admin)/attendance/employee-regularization/[id]/
 */
export default defineGuide({
  key: 'attendance-regularization/detail',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Employee Regularization Details',
  route: '/attendance/employee-regularization/{request}',
  entry: { row: 'attendance-regularization.list', route: '/attendance/employee-regularization' },
  summary: 'One employee’s request to correct a day of attendance, with the current record beside what was asked for, and the form to record your decision.',
  audience: 'Approvers and HR administrators.',
  sections: [
    {
      title: 'Deciding',
      body: 'Click the edit button in the header to open **Review Regularization Request**. It starts with what was requested; change the approved status or times if the request should be granted differently, add comments and click **Save Decision**. The approval buttons and progress in the header then carry the request on to the next approver, or complete it.',
    },
    {
      title: 'When it can be changed',
      body: 'Only while the request is Pending and it is your turn, and only if the day is not locked. Check-out must be after check-in, and both times must fall on the request date (a night shift’s check-out may be the next day).',
    },
  ],
  actions: [
    {
      anchor: 'attendance-regularization/detail.header',
      label: 'Header',
      does: 'Shows the employee and date, history, the approval progress and the buttons that apply to you now, including the edit button for your decision.',
    },
    {
      anchor: 'attendance-regularization/detail.employee_attendance',
      label: 'Employee & Current Attendance',
      does: 'Who the request is for and the day’s attendance as recorded now.',
    },
    {
      anchor: 'attendance-regularization/detail.requested_changes',
      label: 'Requested Changes',
      does: 'The status, leave type or times the employee asked for, and their reason.',
    },
    {
      anchor: 'attendance-regularization/detail.approval',
      label: 'Approval & Review Details',
      does: 'Appears once a decision is saved: the approved status and times, who reviewed, when, and the comments.',
    },
    {
      anchor: 'attendance-regularization/detail.review.submit',
      label: 'Save Decision',
      does: 'Saves the approved values and comments on the request. If the status is On Leave, a leave request for the day is raised against the chosen leave type.',
      permission: 'update',
    },
    {
      anchor: 'attendance-regularization/detail.review.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'attendance-regularization/detail.review.field.approved_status',
      group: 'Review Regularization Request',
      label: 'Approved Status',
      required: true,
      meaning: 'The status the day will have if approved. It starts as the requested status.',
    },
    {
      anchor: 'attendance-regularization/detail.review.field.leave_type',
      group: 'Review Regularization Request',
      label: 'Leave Type',
      required: true,
      meaning: 'The leave the day is charged to. Shown only when the approved status is On Leave.',
    },
    {
      anchor: 'attendance-regularization/detail.review.field.check_in_time',
      group: 'Review Regularization Request',
      label: 'Approved Check-in Time',
      meaning: 'The check-in time the record will take.',
      rules: 'On the request date.',
    },
    {
      anchor: 'attendance-regularization/detail.review.field.check_out_time',
      group: 'Review Regularization Request',
      label: 'Approved Check-out Time',
      meaning: 'The check-out time the record will take.',
      rules: 'After the check-in time.',
    },
    {
      anchor: 'attendance-regularization/detail.review.field.reviewer_comments',
      group: 'Review Regularization Request',
      label: 'Reviewer Comments',
      meaning: 'Your note on the decision. The employee sees it.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'An employee regularization request',
      caption: 'Current attendance, requested changes and the review.',
    },
  ],
  mask: [
    'attendance-regularization/detail.employee_attendance',
  ],
  faqs: [
    {
      q: 'The edit button is missing.',
      a: 'The request is not pending, it is not your turn to act, or you lack the update permission.',
    },
    {
      q: 'Can I approve a different time from the one requested?',
      a: 'Yes. Change the approved times in the review form; the record takes what you approve.',
    },
  ],
  related: ['attendance-regularization', 'attendance-regularization-request'],
})
