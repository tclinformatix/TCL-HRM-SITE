import { defineGuide } from '../../schema.js'

/**
 * Resignation Policy Details — src/app/(admin)/offboarding/resignation-policy/[id]/
 */
export default defineGuide({
  key: 'company-resignation-policy-settings/detail',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'Resignation Policy Details',
  route: '/offboarding/resignation-policy/{policy}',
  entry: {
    row: 'company-resignation-policy-settings.list',
    route: '/offboarding/resignation-policy',
  },
  summary: 'Full specifications, usage count, notes, and edit/delete controls for a single company resignation policy.',
  audience: 'HR administrators.',
  actions: [
    {
      anchor: 'company-resignation-policy-settings/detail.header',
      label: 'Header',
      does: 'Shows the policy name and company with **Edit**, **Delete**, and **History** actions.',
    },
    {
      anchor: 'company-resignation-policy-settings/detail.stats',
      label: 'Summary KPI strip',
      does: 'Displays notice duration, linked resignation count, and company.',
    },
    {
      anchor: 'company-resignation-policy-settings/detail.specs',
      label: 'Policy Specifications',
      does: 'Shows policy name, notice duration, company, offboarding usage, and timestamps.',
    },
    {
      anchor: 'company-resignation-policy-settings/detail.notes',
      label: 'Policy Notes & Guidelines',
      does: 'Displays the optional policy description and terms.',
    },
    {
      anchor: 'company-resignation-policy-settings/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves edits made to this resignation policy.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'company-resignation-policy-settings/detail.edit.field.notice_period_name',
      group: 'Edit Policy',
      label: 'Notice Period Name',
      required: true,
      meaning: 'Updated display name for this notice policy.',
    },
    {
      anchor: 'company-resignation-policy-settings/detail.edit.field.notice_period_days',
      group: 'Edit Policy',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Updated default notice duration in calendar days (0 to 365).',
    },
    {
      anchor: 'company-resignation-policy-settings/detail.edit.field.description',
      group: 'Edit Policy',
      label: 'Description',
      meaning: 'Optional policy terms or notes.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Resignation Policy Details',
      caption: 'Policy specifications, linked resignation count, and guidelines.',
    },
  ],
  related: ['company-resignation-policy-settings', 'employee-resignation-management'],
})
