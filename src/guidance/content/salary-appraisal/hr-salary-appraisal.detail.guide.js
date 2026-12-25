import { defineGuide } from '../../schema.js'

/**
 * Employee Promotion & Appraisal Details — src/app/(admin)/salary-appraisal/hr-salary-appraisal/[id]/
 */
export default defineGuide({
  key: 'hr-salary-appraisal/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'Promotion & Appraisal Details',
  route: '/salary-appraisal/hr-salary-appraisal/{appraisal}',
  entry: {
    row: 'hr-salary-appraisal.list',
    route: '/salary-appraisal/hr-salary-appraisal',
  },
  summary:
    'Inspect an HR promotion, demotion, or salary appraisal record, review current vs proposed placement transitions, and edit or delete the record while it is still scheduled.',
  audience: 'HR administrators.',
  actions: [
    {
      anchor: 'hr-salary-appraisal/detail.header',
      label: 'Header & Actions',
      does: 'Shows employee title, current vs proposed salary subtitle, approval/workflow status badge, and **Submit**, **Edit**, **Delete**, and **Record Audit History** actions.',
    },
    {
      anchor: 'hr-salary-appraisal/detail.financial',
      label: 'Appraisal & Financial Highlights',
      does: 'Summarizes action type, current base salary, salary direction, adjustment rate, delta amount, and final approved salary.',
    },
    {
      anchor: 'hr-salary-appraisal/detail.profile',
      label: 'Employee Profile',
      does: 'Shows employee full name, ID, company, department, designation, and employment status.',
    },
    {
      anchor: 'hr-salary-appraisal/detail.timeline',
      label: 'Timeline & Policy Details',
      does: 'Shows approval status, workflow status, applied status, effective start/end dates, policy exclusion status, and creation mode.',
    },
    {
      anchor: 'hr-salary-appraisal/detail.transition',
      label: 'Position & Structure Transition Comparison',
      does: 'Compares current vs proposed designation, salary structure, working location, department, and base salary with change badges.',
    },
    {
      anchor: 'hr-salary-appraisal/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates an unapplied HR promotion or salary appraisal and re-schedules it for its effective date.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Promotion & Appraisal Details',
      caption: 'Financial highlights, employee profile, timeline details, and placement transition comparison.',
    },
  ],
  mask: ['hr-salary-appraisal/detail.profile'],
  related: [
    'hr-salary-appraisal',
    'auto-created-appraisals',
    'company-salary-appraisal-settings',
  ],
})
