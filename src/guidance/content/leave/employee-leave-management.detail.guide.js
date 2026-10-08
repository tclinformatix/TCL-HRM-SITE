import { defineGuide } from '../../schema.js'

/**
 * Leave request details (HR / approver) — src/app/(admin)/leave-management/employee-leave-management/[id]/
 */
export default defineGuide({
  key: 'employee-leave-management/detail',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'Leave Request Details',
  route: '/leave-management/employee-leave-management/{request}',
  entry: { row: 'employee-leave-management.list', route: '/leave-management/employee-leave-management' },
  summary: 'One leave request: who is asking, for what dates and why, how many days will be charged, and each approver’s decision. This is where an approver approves or rejects, and where the highest layer can override.',
  audience: 'HR administrators and leave approvers.',
  sections: [
    {
      title: 'Acting on the request',
      body: 'Click **Signatory Approvals**. Each approver is listed in order with their status. When it is your turn you see **Approve** and **Reject** beside your name. Both ask for a comment; the comment is required to reject. When the last approver approves, the request becomes Approved, the days are taken from the balance and attendance shows leave.',
    },
    {
      title: 'Override (highest layer only)',
      body: '**Override Approve** lets the top layer approve before the lower layers have, or approve a request that was rejected. **Override Reject** lets it reject before lower layers act, or reverse an Approved request, which gives the charged days back and clears the leave from attendance.',
    },
    {
      title: 'When a reversal is refused',
      body: 'Rejecting or cancelling an approved leave is refused when payroll has locked attendance for any of its days. The message lists the dates; ask payroll to reopen the period first.',
    },
    {
      title: 'Days charged',
      body: 'The total shown is what was charged to the balance when the request was approved, year by year. It does not change if a holiday is added later, so a cancel always returns exactly what was taken.',
    },
  ],
  actions: [
    {
      anchor: 'employee-leave-management/detail.header',
      label: 'Header',
      does: 'Shows the leave type and period. It holds **Edit** and **Cancel**, which appear only while it is your turn on a Pending request, plus the audit history and export buttons you may use.',
    },
    {
      anchor: 'employee-leave-management/detail.signatories_button',
      label: 'Signatory Approvals',
      does: 'Opens the list of approvers with each decision and comment, and the buttons for acting on the request.',
    },
    {
      anchor: 'employee-leave-management/detail.signatories',
      label: 'Signatory Approvals Flow',
      does: 'Every approver in order: line manager, department lead, then each layer. The top shows how many layers have decided.',
    },
    {
      anchor: 'employee-leave-management/detail.approve',
      label: 'Approve',
      does: 'Asks for an optional comment, then records your approval. Shown when it is your turn on a Pending request.',
    },
    {
      anchor: 'employee-leave-management/detail.reject',
      label: 'Reject',
      does: 'Asks for a comment, which is required, then rejects the request. Nothing is charged.',
    },
    {
      anchor: 'employee-leave-management/detail.override_approve',
      label: 'Override Approve',
      does: 'For the highest layer. Approves the request without waiting for the lower layers, or approves a request that was rejected.',
    },
    {
      anchor: 'employee-leave-management/detail.override_reject',
      label: 'Override Reject',
      does: 'For the highest layer. Rejects the request without waiting for the lower layers, or reverses an approved one and gives its days back.',
    },
    {
      anchor: 'employee-leave-management/detail.summary',
      label: 'Summary tiles',
      does: 'The requested duration, the leave type, the current status and the applicant at a glance.',
    },
    {
      anchor: 'employee-leave-management/detail.employee',
      label: 'Employee Profile Information',
      does: 'The employee’s name, ID, designation, department and working location.',
    },
    {
      anchor: 'employee-leave-management/detail.specifications',
      label: 'Leave Application Specifications',
      does: 'Leave type, dates, days charged, when it was applied, whether holidays count, whether it is special leave and who created it.',
    },
    {
      anchor: 'employee-leave-management/detail.reason',
      label: 'Reason for Leave',
      does: 'The reason the employee gave.',
    },
    {
      anchor: 'employee-leave-management/detail.terms',
      label: 'Policy Terms & Guidelines',
      does: 'The terms of the leave type, when it has any.',
    },
    {
      anchor: 'employee-leave-management/detail.documents',
      label: 'Supporting Documents',
      does: 'The files attached to the request. Click one to preview or download it. Only shown when something is attached.',
    },
  ],
  fields: [
    {
      anchor: 'employee-leave-management/detail.action.comments',
      group: 'Approve / Reject',
      label: 'Comments',
      meaning: 'Your note on the decision, kept in the approval trail. Optional when approving.',
      rules: 'Required to reject, and for Override Reject.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'A leave request',
      caption: 'The request and its status.',
    },
    {
      id: 'approvers',
      title: 'Signatory Approvals Flow',
      caption: 'Each approver in order, with their decision.',
      open: ['employee-leave-management/detail.signatories_button'],
    },
  ],
  mask: [
    'employee-leave-management/detail.summary',
    'employee-leave-management/detail.employee',
    'employee-leave-management/detail.specifications',
    'employee-leave-management/detail.reason',
    'employee-leave-management/detail.documents',
    'employee-leave-management/detail.signatories',
  ],
  faqs: [
    {
      q: 'Why do I see no Approve or Reject?',
      a: 'It is not your turn, you are not one of this request’s approvers, or the request is no longer Pending. Look at the approvers’ statuses to see who is next.',
    },
    {
      q: 'Why are Edit and Cancel missing?',
      a: 'They appear only to the approver whose turn it is, while the request is Pending. To reverse an Approved request, use Override Reject as the highest layer.',
    },
    {
      q: 'An approval did not move the request to Approved.',
      a: 'The request becomes Approved when no approver is left waiting. If a line manager or department lead is still pending, or a layer above has not acted, it stays Pending until they do.',
    },
    {
      q: 'Does the employee get told?',
      a: 'Yes. They get a notification when the request is created and when it is approved or rejected, and the next approvers are told when it reaches them.',
    },
  ],
  related: ['employee-leave-management', 'my-leave-requests/detail', 'leave-signatory-layers'],
})
