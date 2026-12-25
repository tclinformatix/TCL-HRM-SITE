import { defineGuide } from '../../schema.js'

/**
 * Termination Policy Details — src/app/(admin)/offboarding/termination-policy/[id]/
 */
export default defineGuide({
  key: 'company-termination-policy-settings/detail',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'Termination Policy Details',
  route: '/offboarding/termination-policy/{policy}',
  entry: {
    row: 'company-termination-policy-settings.list',
    route: '/offboarding/termination-policy',
  },
  summary: 'Full specifications, usage count, notes, and edit/delete controls for a single company termination policy.',
  audience: 'HR administrators.',
  actions: [
    {
      anchor: 'company-termination-policy-settings/detail.header',
      label: 'Header',
      does: 'Shows the policy name and company with **Edit**, **Delete**, and **History** actions.',
    },
    {
      anchor: 'company-termination-policy-settings/detail.stats',
      label: 'Summary KPI strip',
      does: 'Displays notice duration, linked termination count, and company.',
    },
    {
      anchor: 'company-termination-policy-settings/detail.specs',
      label: 'Policy Specifications',
      does: 'Shows policy name, notice duration, company, offboarding usage, and timestamps.',
    },
    {
      anchor: 'company-termination-policy-settings/detail.notes',
      label: 'Policy Notes & Guidelines',
      does: 'Displays the optional policy description and terms.',
    },
    {
      anchor: 'company-termination-policy-settings/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves edits made to this termination policy.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'company-termination-policy-settings/detail.edit.field.notice_period_name',
      group: 'Edit Policy',
      label: 'Notice Period Name',
      required: true,
      meaning: 'Updated display name for this termination notice policy.',
    },
    {
      anchor: 'company-termination-policy-settings/detail.edit.field.notice_period_days',
      group: 'Edit Policy',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Updated default notice duration in calendar days (0 to 365).',
    },
    {
      anchor: 'company-termination-policy-settings/detail.edit.field.description',
      group: 'Edit Policy',
      label: 'Description',
      meaning: 'Optional policy terms or notes.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Termination Policy Details',
      caption: 'Policy specifications, linked termination count, and guidelines.',
    },
  ],
  related: ['company-termination-policy-settings', 'employee-termination-management'],
})
