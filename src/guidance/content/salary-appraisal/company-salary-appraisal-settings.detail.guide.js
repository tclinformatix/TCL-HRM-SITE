import { defineGuide } from '../../schema.js'

/**
 * Salary Appraisal Setting Details — src/app/(admin)/salary-appraisal/company-salary-appraisal-settings/[id]/
 */
export default defineGuide({
  key: 'company-salary-appraisal-settings/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'Salary Appraisal Setting Details',
  route: '/salary-appraisal/company-salary-appraisal-settings/{setting}',
  entry: {
    row: 'company-salary-appraisal-settings.list',
    route: '/salary-appraisal/company-salary-appraisal-settings',
  },
  summary:
    'Inspect and update a company’s annual appraisal percentage and execution schedule, review audit history, and add or remove exempted employees.',
  audience: 'HR and Payroll administrators.',
  actions: [
    {
      anchor: 'company-salary-appraisal-settings/detail.header',
      label: 'Header & Actions',
      does: 'Shows the company name, current policy percentage and schedule, and actions to **Edit**, **Delete** (if no increment requests reference it), or view **Record Audit History**.',
    },
    {
      anchor: 'company-salary-appraisal-settings/detail.policy',
      label: 'Appraisal Policy & Schedule',
      does: 'Displays the company name, configured annual appraisal percentage, and scheduled execution day and month.',
    },
    {
      anchor: 'company-salary-appraisal-settings/detail.exemptions',
      label: 'Exempted Employees',
      does: 'Lists employees excluded from automated yearly appraisals with search, pagination, **Add Exempt Employees**, and single or bulk **Remove Exemption** controls.',
    },
    {
      anchor: 'company-salary-appraisal-settings/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the company’s annual appraisal percentage, execution month, and execution day.',
      permission: 'update',
    },
    {
      anchor: 'company-salary-appraisal-settings/detail.exempt.submit',
      label: 'Add Exempt Employees',
      does: 'Appends the newly selected employees to the company’s automated-appraisal exemption list.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Salary Appraisal Setting Details',
      caption: 'Policy summary card and exempted employees table with add/remove controls.',
    },
  ],
  related: [
    'company-salary-appraisal-settings',
    'auto-created-appraisals',
    'hr-salary-appraisal',
  ],
})
