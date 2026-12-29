import { defineGuide } from '../../schema.js'

/**
 * Onboarding request — src/app/(admin)/employee-onboarding/onboarding-requests/[id]/
 */
export default defineGuide({
  key: 'onboarding-requests/detail',
  version: 1,
  updated: '2026-12-29',
  module: 'Employees',
  title: 'Onboarding Request Details',
  route: '/employee-onboarding/onboarding-requests/{request}',
  entry: { row: 'onboarding-requests.list', route: '/employee-onboarding/onboarding-requests' },
  summary:
    'Everything submitted in one request, who has to decide, and what happened to it.',
  audience: 'HR administrators and signatories.',
  sections: [
    {
      title: 'What you are approving',
      body: 'A **New** request lists every section that was filled in, with its documents to download. An **Update** request shows each changed field with its **Current** and **Requested** value.',
    },
    {
      title: 'Deciding',
      body: 'Approve or reject in the signatory card at the bottom of the page. A rejection needs a comment. If the employee’s information has changed since the request was made, approval is refused and the message says what changed.',
    },
    {
      title: 'If something goes wrong',
      body: 'A yellow message means the signatories have not received the request; use **Send for Approval**. A red one means it was approved but could not be applied; fix the cause it names and use **Try Again**.',
    },
  ],
  actions: [
    {
      anchor: 'onboarding-requests/detail.header',
      label: 'Header',
      does: 'Shows the employee and status, with the history of the request and the buttons that apply now.',
    },
    {
      anchor: 'onboarding-requests/detail.view_employee',
      label: 'View Employee',
      does: 'Opens the employee’s profile. Shown once the employee exists.',
    },
    {
      anchor: 'onboarding-requests/detail.resend',
      label: 'Send for Approval or Try Again',
      does: 'Sends a request the signatories did not receive, or applies an approved one again.',
      permission: 'update',
    },
    {
      anchor: 'onboarding-requests/detail.edit_resubmit',
      label: 'Edit & Resubmit',
      does: 'Opens the Add Employee form with everything filled in, to correct a rejected new employee. Attached files are kept unless you remove or replace them.',
      permission: 'update',
    },
    {
      anchor: 'onboarding-requests/detail.request',
      label: 'Request',
      does: 'Who it is for, where it came from, who submitted it and who decided.',
    },
    {
      anchor: 'onboarding-requests/detail.changes',
      label: 'Submitted information',
      does: 'What would be added, changed or deleted, section by section.',
    },
  ],
  screens: [
    { id: 'detail', title: 'An onboarding request', caption: 'What was submitted, and who has to approve it.' },
  ],
  mask: ['onboarding-requests/detail.header', 'onboarding-requests/detail.request', 'onboarding-requests/detail.changes'],
  faqs: [
    {
      q: 'Why is there no Edit & Resubmit?',
      a: 'It is only for rejected requests for new employees, and needs permission to update onboarding requests.',
    },
  ],
  related: ['onboarding-requests', 'add-employee'],
})
