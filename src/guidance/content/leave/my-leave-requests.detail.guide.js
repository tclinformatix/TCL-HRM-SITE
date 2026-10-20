import { defineGuide } from '../../schema.js'

/**
 * Leave request details (employee) — src/app/(admin)/leave-management/my-leave-requests/[id]/
 */
export default defineGuide({
  key: 'my-leave-requests/detail',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'My Leave Request Details',
  route: '/leave-management/my-leave-requests/{request}',
  entry: { row: 'my-leave-requests.list', route: '/leave-management/my-leave-requests' },
  summary: 'One of your leave requests: the dates, how many days were charged, the reason, its status and each approver’s decision. This is where you cancel or change a request.',
  audience: 'Every employee.',
  sections: [
    {
      title: 'Cancelling',
      body: 'Use **Cancel** in the header. A **Pending** request can always be cancelled. An **Approved** request can be cancelled until 11:59 PM on the day before it starts. The days that were charged come back to your balance, and the leave is cleared from your attendance. If payroll has already locked any day of the leave, the cancel is refused and the message lists the dates.',
    },
    {
      title: 'Editing',
      body: 'Use **Edit** while the request is Pending. It is refused once any approver has approved or rejected the request; then cancel it and apply again.',
    },
    {
      title: 'The approval trail',
      body: '**Signatory Approvals** lists every approver in order with Approved, Rejected or Pending and their comment. A rejection needs a reason, which you can read there. The approvers’ own buttons appear in that list for them only.',
    },
  ],
  actions: [
    {
      anchor: 'my-leave-requests/detail.header',
      label: 'Header',
      does: 'Shows the leave type and the period. **Cancel** sits beside **Signatory Approvals** when you may cancel; **Edit** and **Export PDF** are in the **Actions** menu.',
    },
    {
      anchor: 'my-leave-requests/detail.signatories',
      label: 'Signatory Approvals',
      does: 'Opens the list of approvers with each decision and comment. Shown once approvers have been set for the request.',
    },
    {
      anchor: 'my-leave-requests/detail.summary',
      label: 'Summary tiles',
      does: 'The requested duration, the leave type, the current status and the approval workflow at a glance.',
    },
    {
      anchor: 'my-leave-requests/detail.specifications',
      label: 'Leave Specifications',
      does: 'Leave type, start and end dates, total days charged, when you applied, whether holidays count, whether it is special leave and who created it.',
    },
    {
      anchor: 'my-leave-requests/detail.reason',
      label: 'Reason for Leave',
      does: 'The reason you gave.',
    },
    {
      anchor: 'my-leave-requests/detail.terms',
      label: 'Policy Terms & Guidelines',
      does: 'The terms of the leave type, when the policy has any.',
    },
    {
      anchor: 'my-leave-requests/detail.documents',
      label: 'Supporting Documents',
      does: 'The files attached to the request. Click one to preview or download it. Only shown when something is attached.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'A leave request',
      caption: 'The dates, the status and the people deciding.',
    },
  ],
  mask: [
    'my-leave-requests/detail.specifications',
    'my-leave-requests/detail.reason',
    'my-leave-requests/detail.documents',
  ],
  faqs: [
    {
      q: 'Why is Cancel missing?',
      a: 'The request is Rejected or Cancelled, it is Approved and the leave starts today or has started, or you do not have the cancel permission. Ask HR to reverse it.',
    },
    {
      q: 'Why are the days different from what I picked?',
      a: 'Holidays and weekly offs are not charged unless the policy counts them. The total is the number of days charged to your balance, and it stays fixed once approved even if a holiday is added later.',
    },
  ],
  related: ['my-leave-requests', 'employee-leave-management/detail'],
})
