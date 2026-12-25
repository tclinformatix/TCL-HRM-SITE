import { defineGuide } from '../../schema.js'

/**
 * Employee Termination Details — src/app/(admin)/offboarding/employee-termination-management/[id]/
 */
export default defineGuide({
  key: 'employee-termination-management/detail',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'Employee Termination Details',
  route: '/offboarding/employee-termination-management/{record}',
  entry: {
    row: 'employee-termination-management.list',
    route: '/offboarding/employee-termination-management',
  },
  summary: 'Full termination record: employee profile, termination terms and timeline, financial settlement and mutual agreement status, attached documents, signatory flow, and workflow actions.',
  audience: 'HR administrators and approvers.',
  actions: [
    {
      anchor: 'employee-termination-management/detail.header',
      label: 'Header',
      does: 'Shows employee name, status, signatory approvals, and **Edit**, **Submit**, **Cancel**, and **History** actions.',
    },
    {
      anchor: 'employee-termination-management/detail.stats',
      label: 'Summary KPI strip',
      does: 'Highlights termination type, notice policy, last working day, and status.',
    },
    {
      anchor: 'employee-termination-management/detail.profile',
      label: 'Employee Profile',
      does: 'Displays employee full name, ID, department, designation, and employment status.',
    },
    {
      anchor: 'employee-termination-management/detail.terms',
      label: 'Termination Terms & Timeline',
      does: 'Shows termination type, reason, initiator, policy, notice days, last working day, exit date, and effective date.',
    },
    {
      anchor: 'employee-termination-management/detail.financial',
      label: 'Financial & Agreement Overview',
      does: 'Shows payment in lieu, settlement amount, mutual agreement badge, and agreement date.',
    },
    {
      anchor: 'employee-termination-management/detail.statement',
      label: 'Statement, Comments & Documents',
      does: 'Displays reason details, employee comments, and downloadable termination letter and supporting documents.',
    },
    {
      anchor: 'employee-termination-management/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves edits to a Draft termination record.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'employee-termination-management/detail.edit.field.notice_period_type',
      group: 'Edit Termination',
      label: 'Notice Period Policy',
      required: true,
      meaning: 'Updated company termination policy.',
    },
    {
      anchor: 'employee-termination-management/detail.edit.field.termination_type',
      group: 'Edit Termination',
      label: 'Termination Type',
      required: true,
      meaning: 'Updated termination classification.',
    },
    {
      anchor: 'employee-termination-management/detail.edit.field.termination_reason',
      group: 'Edit Termination',
      label: 'Termination Reason',
      required: true,
      meaning: 'Updated termination reason.',
    },
    {
      anchor: 'employee-termination-management/detail.edit.field.notice_period_start_date',
      group: 'Edit Termination',
      label: 'Notice Period Start Date',
      required: true,
      meaning: 'Updated notice start date.',
    },
    {
      anchor: 'employee-termination-management/detail.edit.field.actual_notice_period_days',
      group: 'Edit Termination',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Updated actual notice duration in days.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Employee Termination Details',
      caption: 'Employee profile, timeline, financial settlement, and signatory status.',
    },
  ],
  mask: ['employee-termination-management/detail.profile'],
  related: ['employee-termination-management', 'company-termination-policy-settings'],
})
