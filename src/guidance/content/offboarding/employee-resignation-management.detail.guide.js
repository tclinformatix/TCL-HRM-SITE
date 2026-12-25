import { defineGuide } from '../../schema.js'

/**
 * Employee Resignation Details — src/app/(admin)/offboarding/employee-resignation-management/[id]/
 */
export default defineGuide({
  key: 'employee-resignation-management/detail',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'Employee Resignation Details',
  route: '/offboarding/employee-resignation-management/{request}',
  entry: {
    row: 'employee-resignation-management.list',
    route: '/offboarding/employee-resignation-management',
  },
  summary: 'Complete resignation record for an employee: profile summary, notice period timeline, calculated exit date, attached letter, signatory approval flow, and workflow actions.',
  audience: 'HR administrators and approvers.',
  actions: [
    {
      anchor: 'employee-resignation-management/detail.header',
      label: 'Header',
      does: 'Displays employee name, status, signatory approvals, and **Edit**, **Submit**, **Cancel**, and **History** actions according to backend flags.',
    },
    {
      anchor: 'employee-resignation-management/detail.stats',
      label: 'Summary KPI strip',
      does: 'Highlights resignation reason, notice policy, last working day, and status.',
    },
    {
      anchor: 'employee-resignation-management/detail.profile',
      label: 'Employee Profile',
      does: 'Shows employee full name, ID, department, designation, and current employment status.',
    },
    {
      anchor: 'employee-resignation-management/detail.terms',
      label: 'Resignation Terms & Timeline',
      does: 'Shows submission date, notice dates, standard/actual notice days, exit date, and payment in lieu.',
    },
    {
      anchor: 'employee-resignation-management/detail.statement',
      label: 'Statement & Comments',
      does: 'Displays reason details, employee comments, and the downloadable resignation letter.',
    },
    {
      anchor: 'employee-resignation-management/detail.edit.submit',
      label: 'Update Resignation',
      does: 'Saves changes made to a Draft resignation request.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'employee-resignation-management/detail.edit.field.resignation_reason',
      group: 'Edit Resignation',
      label: 'Resignation Reason',
      required: true,
      meaning: 'Updated reason for resignation.',
    },
    {
      anchor: 'employee-resignation-management/detail.edit.field.notice_period_type',
      group: 'Edit Resignation',
      label: 'Notice Period Policy',
      required: true,
      meaning: 'Updated company resignation policy.',
    },
    {
      anchor: 'employee-resignation-management/detail.edit.field.notice_period_start_date',
      group: 'Edit Resignation',
      label: 'Notice Start Date',
      required: true,
      meaning: 'Updated start date of the notice period.',
    },
    {
      anchor: 'employee-resignation-management/detail.edit.field.notice_period_days',
      group: 'Edit Resignation',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Updated actual notice days.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Employee Resignation Details',
      caption: 'Employee profile, notice timeline, signatory progress, and attached documents.',
    },
  ],
  mask: ['employee-resignation-management/detail.profile'],
  related: ['employee-resignation-management', 'company-resignation-policy-settings'],
})
