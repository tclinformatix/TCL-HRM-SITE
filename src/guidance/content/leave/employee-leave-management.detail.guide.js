import { defineGuide } from '../../schema.js'

/**
 * Leave request details (HR / approver) — src/app/(admin)/leave-management/employee-leave-management/[id]/
 */
export default defineGuide({
  key: 'employee-leave-management/detail',
  version: 2,
  updated: '2026-10-14',
  module: 'Leave Management',
  title: 'Leave Request Details',
  route: '/leave-management/employee-leave-management/{request}',
  entry: { row: 'employee-leave-management.list', route: '/leave-management/employee-leave-management' },
  summary: 'One leave request: who is asking, for what dates and why, with any attached documents. Below it, the employee’s other leave requests and how many days they still have this year. This is where an approver approves or rejects, and where the highest layer can override.',
  audience: 'HR administrators and leave approvers.',
  sections: [
    {
      title: 'What the page shows',
      body: '**Employee Details** and **Leave Details** sit side by side at the top. Below them, **Leave History** lists the employee’s other leave requests and **Availability** shows what they have left of each leave type this year. Use both to judge the request before you approve it.',
    },
    {
      title: 'Attached documents',
      body: 'Documents are listed under **Leave Details**. Click one to preview it inside the page: images and PDFs display directly; other file types can be saved with **Download**. Files are only reachable from this page while you are signed in; they have no public link to copy or share.',
    },
    {
      title: 'Leave History',
      body: 'Every other request this employee made for the chosen year, whatever its status, latest start date first. The request you are looking at is left out. A request that runs across the new year shows under both years. Change **Year** to look further back.',
    },
    {
      title: 'Availability',
      body: '**Total** is the yearly allowance set on the leave policy; for earned leave, which has no fixed allowance, it is what has been earned so far. **Availed Days** have been approved and taken. **Pending Days** are held by requests still waiting for approval, this one included if it is Pending. **Available Days** is what the employee can still request: the balance (including any days carried forward) less the pending days.',
    },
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
      anchor: 'employee-leave-management/detail.employee',
      label: 'Employee Details',
      does: 'The employee’s ID, name, designation, department and location.',
    },
    {
      anchor: 'employee-leave-management/detail.leave',
      label: 'Leave Details',
      does: 'Leave type, total days, the from and to dates, the reason, and any attached documents.',
    },
    {
      anchor: 'employee-leave-management/detail.documents',
      label: 'Documents',
      does: 'The files attached to the request. Click one to preview it in a window on this page. Shows a dash when nothing is attached.',
    },
    {
      anchor: 'employee-leave-management/detail.document_download',
      label: 'Download',
      does: 'In the document preview. Saves the file to your computer.',
    },
    {
      anchor: 'employee-leave-management/detail.history',
      label: 'Leave History',
      does: 'The employee’s other leave requests for the chosen year, latest start date first, with leave type, dates, days and status. Click a row to open that request.',
    },
    {
      anchor: 'employee-leave-management/detail.availability',
      label: 'Availability',
      does: 'For each active leave type this year: the policy total, days availed, days waiting in pending requests, and the days still available to request.',
    },
  ],
  fields: [
    {
      anchor: 'employee-leave-management/detail.history.year',
      group: 'Leave History',
      label: 'Year',
      meaning: 'Which year’s requests the history lists.',
      rules: 'Starts on the current year. Changing it goes back to the first page.',
    },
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
      id: 'history',
      title: 'Leave History and Availability',
      caption: 'The employee’s other requests this year and the days they have left of each leave type.',
      scrollTo: 'employee-leave-management/detail.availability',
    },
    {
      id: 'approvers',
      title: 'Signatory Approvals Flow',
      caption: 'Each approver in order, with their decision.',
      open: ['employee-leave-management/detail.signatories_button'],
    },
  ],
  mask: [
    'employee-leave-management/detail.employee',
    'employee-leave-management/detail.leave',
    'employee-leave-management/detail.history',
    'employee-leave-management/detail.availability',
    'employee-leave-management/detail.signatories',
  ],
  faqs: [
    {
      q: 'Why does Total minus Availed and Pending not equal Available Days?',
      a: 'Available Days also counts days carried forward from last year, which are not part of the policy total. For earned leave the total is what has been earned so far.',
    },
    {
      q: 'Why is this request missing from Leave History?',
      a: 'The history leaves out the request you are viewing; its details are at the top of the page. Open another request and this one appears in its history.',
    },
    {
      q: 'Can I open a document in a new tab or copy its link?',
      a: 'No. Documents are previewed inside the page only. Use **Download** in the preview to keep a copy.',
    },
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
