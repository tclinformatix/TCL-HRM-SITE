import { defineGuide } from '../../schema.js'

/**
 * Onboarding Requests — src/app/(admin)/employee-onboarding/onboarding-requests/
 */
export default defineGuide({
  key: 'onboarding-requests',
  version: 1,
  updated: '2026-12-29',
  module: 'Employees',
  title: 'Onboarding Requests',
  route: '/employee-onboarding/onboarding-requests',
  summary:
    'New employees and changes to existing employees wait here for the “Employee Onboarding” signatories. Nothing reaches the employee’s record until a request is approved.',
  audience: 'HR administrators and signatories.',
  sections: [
    {
      title: 'New and Update',
      body: 'A **New** request is a person being added, from **Add Employee** or a bulk upload. An **Update** request changes an existing employee, from their profile, **Employee Salary Structures** or a bulk upload.',
    },
    {
      title: 'Status',
      body: 'A request is **Pending** until the last signatory approves it (**Approved**, and the employee is created or updated) or any signatory rejects it (**Rejected**, and nothing changes).',
    },
    {
      title: 'After a rejection',
      body: 'HR can correct a rejected **New** request with **Edit & Resubmit** on its page. For a rejected **Update**, make the change again where it was made.',
    },
    {
      title: 'Deciding several at once',
      body: 'Requests waiting for you have a checkbox. Tick them and use **Bulk Approve** or **Bulk Reject**. It decides your own step only, and one request failing does not stop the others: the results list says what happened to each.',
    },
  ],
  actions: [
    {
      anchor: 'onboarding-requests.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose requests are listed. Until one is chosen, nothing is listed.',
    },
    {
      anchor: 'onboarding-requests.filter.status',
      label: 'Status filter',
      does: 'Shows only **Pending**, **Approved** or **Rejected** requests.',
    },
    {
      anchor: 'onboarding-requests.filter.request_type',
      label: 'Request Type filter',
      does: 'Shows only **New** employees or only **Update** requests.',
    },
    {
      anchor: 'onboarding-requests.filter.source',
      label: 'Source filter',
      does: 'Shows only requests made in one place, such as a bulk upload.',
    },
    {
      anchor: 'onboarding-requests.list.search',
      label: 'Search',
      does: 'Finds requests by employee ID, employee name or who submitted them.',
    },
    {
      anchor: 'onboarding-requests.list',
      label: 'Requests list',
      does: 'One row per request. Click a row to see everything that was submitted.',
    },
    {
      anchor: 'onboarding-requests.bulk_approve',
      label: 'Bulk Approve',
      does: 'Approves your step on every ticked request. Shown when a request is waiting for you.',
    },
    {
      anchor: 'onboarding-requests.bulk_reject',
      label: 'Bulk Reject',
      does: 'Rejects every ticked request with one comment, which is required.',
    },
  ],
  screens: [
    { id: 'list', title: 'The Onboarding Requests page', caption: 'Choose a company to see its requests.' },
  ],
  mask: ['onboarding-requests.list'],
  faqs: [
    {
      q: 'Why do some rows have no checkbox?',
      a: 'They are already decided, or it is someone else’s turn to decide.',
    },
    {
      q: 'Why can’t I submit a second change for the same section?',
      a: 'One change per section can wait at a time. Once the first is decided you can submit another.',
    },
  ],
  related: ['add-employee', 'onboarding-requests/detail', 'employee/detail'],
})
