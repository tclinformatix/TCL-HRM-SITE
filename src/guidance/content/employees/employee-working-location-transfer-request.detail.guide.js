import { defineGuide } from '../../schema.js'

/**
 * Transfer request details — src/app/(admin)/employees/working-location-transfer-requests/[id]/
 */
export default defineGuide({
  key: 'employee-working-location-transfer-request/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Transfer Request Details',
  route: '/employees/working-location-transfer-requests/{request}',
  entry: { row: 'employee-working-location-transfer-request.list', route: '/employees/working-location-transfer-requests' },
  summary: 'One transfer request: where it is going, when, why, and where it stands in the approval.',
  audience: 'All employees.',
  sections: [
    {
      title: 'What you can do here',
      body: 'The header buttons depend on the status. A **Draft** can be **Submitted**, edited or **Cancelled**. Once it is Pending, the header shows who has approved and who is yet to; it can no longer be changed from here.',
    },
  ],
  actions: [
    {
      anchor: 'employee-working-location-transfer-request/detail.header',
      label: 'Header',
      does: 'Shows the request’s effective date and the buttons that apply now: **Submit**, **Edit**, **Cancel**, **Delete**, and the approval progress.',
    },
    {
      anchor: 'employee-working-location-transfer-request/detail.transfer_route_schedule',
      label: 'Transfer Route & Schedule',
      does: 'The status, whether the transfer has been applied, the effective date, and the current and destination locations.',
    },
    {
      anchor: 'employee-working-location-transfer-request/detail.transfer_reason_justification',
      label: 'Transfer Reason & Justification',
      does: 'The reason written with the request.',
    },
    {
      anchor: 'employee-working-location-transfer-request/detail.employee_initiator_profile',
      label: 'Employee & Initiator Profile',
      does: 'The employee being moved, and who filed the request.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'A transfer request',
      caption: 'Route, date, reason and approval status.',
    },
  ],
  mask: [
    'employee-working-location-transfer-request/detail.employee_initiator_profile',
  ],
  faqs: [
    {
      q: 'What does Transfer Applied mean?',
      a: '**Yes** means the working location has already been changed. **No** means it has not happened yet, for example because the transfer date is still ahead or the request is not approved.',
    },
  ],
  related: ['employee-working-location-transfer-request'],
})
