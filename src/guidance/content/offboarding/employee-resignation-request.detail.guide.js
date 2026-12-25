import { defineGuide } from '../../schema.js'

/**
 * My Resignation Request Details — src/app/(admin)/offboarding/my-resignation-requests/[id]/
 */
export default defineGuide({
  key: 'employee-resignation-request/detail',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'My Resignation Request Details',
  route: '/offboarding/my-resignation-requests/{request}',
  entry: {
    row: 'employee-resignation-request.list',
    route: '/offboarding/my-resignation-requests',
  },
  summary: 'Shows your resignation terms, calculated last working day, attached letter, approval progress, and draft actions (Edit, Submit, Cancel).',
  audience: 'Employees.',
  actions: [
    {
      anchor: 'employee-resignation-request/detail.header',
      label: 'Header',
      does: 'Shows status, signatory approval tracker, and **Edit**, **Submit**, or **Cancel** actions while the request is in Draft.',
    },
    {
      anchor: 'employee-resignation-request/detail.stats',
      label: 'Summary KPI strip',
      does: 'Highlights resignation reason, notice policy, last working day, and status.',
    },
    {
      anchor: 'employee-resignation-request/detail.profile',
      label: 'Employee Profile',
      does: 'Displays your employee ID, department, designation, and status.',
    },
    {
      anchor: 'employee-resignation-request/detail.terms',
      label: 'Resignation Terms & Timeline',
      does: 'Lists submission date, notice dates, standard/actual notice days, exit date, and payment in lieu.',
    },
    {
      anchor: 'employee-resignation-request/detail.statement',
      label: 'Statement & Comments',
      does: 'Shows reason details, employee comments, and the downloadable resignation letter.',
    },
    {
      anchor: 'employee-resignation-request/detail.edit.submit',
      label: 'Update Resignation',
      does: 'Saves edits to a Draft resignation request.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'employee-resignation-request/detail.edit.field.resignation_reason',
      group: 'Edit Resignation',
      label: 'Resignation Reason',
      required: true,
      meaning: 'Updated reason for resigning.',
    },
    {
      anchor: 'employee-resignation-request/detail.edit.field.notice_period_type',
      group: 'Edit Resignation',
      label: 'Notice Period Policy',
      required: true,
      meaning: 'Updated notice period policy.',
    },
    {
      anchor: 'employee-resignation-request/detail.edit.field.notice_period_start_date',
      group: 'Edit Resignation',
      label: 'Notice Start Date',
      required: true,
      meaning: 'Updated first day of notice period.',
    },
    {
      anchor: 'employee-resignation-request/detail.edit.field.notice_period_days',
      group: 'Edit Resignation',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Updated actual notice period length in days.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Resignation Request Details',
      caption: 'Timeline, approval state, and actions for your resignation request.',
    },
  ],
  mask: ['employee-resignation-request/detail.profile'],
  related: ['employee-resignation-request', 'employee-resignation-management'],
})
