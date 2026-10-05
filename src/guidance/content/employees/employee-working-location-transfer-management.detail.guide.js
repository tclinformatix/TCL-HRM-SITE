import { defineGuide } from '../../schema.js'

/**
 * Transfer details — src/app/(admin)/employees/employee-working-location-transfer-management/[id]/
 */
export default defineGuide({
  key: 'employee-working-location-transfer-management/detail',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Working Location Transfer Details',
  route: '/employees/employee-working-location-transfer-management/{transfer}',
  entry: { row: 'employee-working-location-transfer-management.list', route: '/employees/employee-working-location-transfer-management' },
  summary: 'One transfer: the employee, where they are moving, when and why, and where it stands in the approval.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'What you can do here',
      body: 'The header buttons depend on the status. A **Draft** can be **Submitted**, edited or deleted. A submitted transfer can be **Cancelled**. Once it is Pending, the header also shows who has approved and who is yet to.',
    },
  ],
  actions: [
    {
      anchor: 'employee-working-location-transfer-management/detail.header',
      label: 'Header',
      does: 'Shows the employee and effective date, and the buttons that apply now: **Submit**, **Edit**, **Cancel**, **Delete**, and the approval progress.',
    },
    {
      anchor: 'employee-working-location-transfer-management/detail.transfer_route_schedule',
      label: 'Transfer Route & Schedule',
      does: 'The status, whether the transfer has been applied, the effective date, and the current and destination locations.',
    },
    {
      anchor: 'employee-working-location-transfer-management/detail.transfer_reason_justification',
      label: 'Transfer Reason & Justification',
      does: 'The reason written with the transfer.',
    },
    {
      anchor: 'employee-working-location-transfer-management/detail.employee_initiator_profile',
      label: 'Employee & Initiator Profile',
      does: 'The employee being moved, and who filed the transfer.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'A working location transfer',
      caption: 'Route, date, reason and approval status.',
    },
  ],
  mask: [
    'employee-working-location-transfer-management/detail.employee_initiator_profile',
  ],
  faqs: [
    {
      q: 'Can I undo an approved transfer?',
      a: 'Not with Cancel; that works only on a Draft or Pending transfer. Once approved, only a rejection in the approval flow reverses it. If the move has already happened and the employee has not been moved again since, they go back to their old location.',
    },
  ],
  related: ['employee-working-location-transfer-management'],
})
