import { defineGuide } from '../../schema.js'

/**
 * Employee Regularization — src/app/(admin)/attendance/employee-regularization/
 */
export default defineGuide({
  key: 'attendance-regularization',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Employee Regularization',
  route: '/attendance/employee-regularization',
  summary: 'The requests employees have made to correct their attendance, for the people whose turn it is to approve them. Open a request to compare the current record with what is asked for, adjust it if needed and record your decision. An approved request changes the attendance record.',
  audience: 'Approvers and HR administrators.',
  sections: [
    {
      title: 'Whose turn it is',
      body: 'Each request moves through the approvers set up for the company, in order. You can act on a request only while it is **Pending** and it is your turn; otherwise you can read it but not change it.',
    },
    {
      title: 'What approval does',
      body: 'On approval the attendance record takes the approved status and times and is marked as regularized, so later syncs and recalculations leave it as approved. Approving **On Leave** also raises a leave request for that day against the chosen leave type.',
    },
    {
      title: 'Locked days',
      body: 'A request for a locked day cannot be approved or changed, because the period has been closed. Unlock the period on **Attendance Records** first.',
    },
  ],
  actions: [
    {
      anchor: 'attendance-regularization.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose requests are listed.',
    },
    {
      anchor: 'attendance-regularization.filter.requested-status',
      label: 'Requested Status filter',
      does: 'Shows only requests asking for the chosen status.',
    },
    {
      anchor: 'attendance-regularization.filter.status',
      label: 'Status filter',
      does: 'Shows only requests that are Pending, Approved or Rejected.',
    },
    {
      anchor: 'attendance-regularization.filter.start_date',
      label: 'Start Date',
      does: 'Shows requests for days on or after this date.',
    },
    {
      anchor: 'attendance-regularization.filter.end_date',
      label: 'End Date',
      does: 'Shows requests for days on or before this date.',
    },
    {
      anchor: 'attendance-regularization.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'attendance-regularization.list',
      label: 'Employee regularization requests',
      does: 'One row per request with the employee, the day, the current and requested attendance and the status. Click a row to review it.',
    },
  ],
  flows: [
    {
      id: 'review-request',
      title: 'Review a request',
      steps: [
        {
          anchor: 'attendance-regularization.filter.status',
          title: 'Find pending requests',
          text: 'Choose **Pending** in **Status**.',
        },
        {
          anchor: 'attendance-regularization.list',
          title: 'Open a request',
          text: 'Click the row to open it, compare **Current Attendance** with **Requested Changes**, then use the buttons in the header to edit the decision and approve or reject.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'The Employee Regularization page',
      caption: 'Choose a company to see the requests awaiting review.',
    },
  ],
  mask: [
    'attendance-regularization.list',
  ],
  faqs: [
    {
      q: 'Why can’t I edit a request?',
      a: 'It is not pending, it is not your turn in the approval order, or the day is locked. Check the approval progress in the header.',
    },
    {
      q: 'Why don’t I see any requests?',
      a: 'Choose the company, and check the filters. Employees must first submit their drafts.',
    },
  ],
  related: ['attendance-regularization/detail', 'attendance-regularization-request', 'record-attendance'],
})
