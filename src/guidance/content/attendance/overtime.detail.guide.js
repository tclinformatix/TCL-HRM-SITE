import { defineGuide } from '../../schema.js'

/**
 * Overtime Record details — src/app/(admin)/attendance/overtime-record/[id]/
 */
export default defineGuide({
  key: 'overtime/detail',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Overtime Record Details',
  route: '/attendance/overtime-record/{record}',
  entry: { row: 'overtime.record.list', route: '/attendance/overtime?tab=overtime-record' },
  summary: 'One overtime claim: the employee, the type, the date, hours, rate and total, and the decision made on it. This is where a pending record is approved or rejected.',
  audience: 'HR and payroll administrators, and approvers.',
  sections: [
    {
      title: 'Approving or rejecting',
      body: 'While a record is **Pending Approval**, users with the approve permission see **Approve** and **Reject** in the header. Both ask for remarks; remarks are required to reject. The decision, who made it and when are shown in the **Action & Remarks Log**.',
    },
    {
      title: 'What can still change',
      body: 'Records made by attendance start with an hourly rate of 0; edit the record and set the rate before approving. A paid record cannot be edited, and an approved or paid record cannot be deleted. Approved records are paid with the pay run of their pay period.',
    },
  ],
  actions: [
    {
      anchor: 'overtime/detail.header',
      label: 'Header',
      does: 'Shows the employee and overtime type. It has the edit, history and delete buttons you are allowed to use.',
    },
    {
      anchor: 'overtime/detail.approve',
      label: 'Approve',
      does: 'Asks for optional remarks, then marks the record Approved so payroll includes it. Only shown for a pending record.',
      permission: 'approve',
    },
    {
      anchor: 'overtime/detail.reject',
      label: 'Reject',
      does: 'Asks for remarks, which are required, then marks the record Rejected. Only shown for a pending record.',
      permission: 'approve',
    },
    {
      anchor: 'overtime/detail.employee',
      label: 'Employee Information',
      does: 'The employee’s name and ID, and the status of the record.',
    },
    {
      anchor: 'overtime/detail.overtime_details',
      label: 'Overtime Details',
      does: 'The type, date, pay period, hours worked, hourly rate and the total amount.',
    },
    {
      anchor: 'overtime/detail.action_log',
      label: 'Action & Remarks Log',
      does: 'Who approved or rejected the record, when, and their remarks. Shown once a decision is made.',
    },
  ],
  fields: [
    {
      anchor: 'overtime/detail.approval.remarks',
      group: 'Approve / Reject',
      label: 'Remarks',
      meaning: 'The reason for the decision, kept in the log. Optional when approving.',
      rules: 'Required to reject.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'An overtime record',
      caption: 'The claim, and the decision made on it.',
    },
  ],
  mask: [
    'overtime/detail.employee',
    'overtime/detail.overtime_details',
  ],
  faqs: [
    {
      q: 'Why are Approve and Reject missing?',
      a: 'The record is no longer pending, or you do not have the approve permission.',
    },
    {
      q: 'Can I undo an approval?',
      a: 'No. Once approved, a record cannot be reverted or deleted from this page. Check the hours and rate before approving.',
    },
  ],
  related: ['overtime', 'record-attendance'],
})
