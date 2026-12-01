import { defineGuide } from '../../schema.js'

/**
 * Automated Salary Appraisal Details — src/app/(admin)/salary-appraisal/automated-salary-appraisal/[id]/
 */
export default defineGuide({
  key: 'auto-created-appraisals/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'Automated Salary Appraisal Details',
  route: '/salary-appraisal/automated-salary-appraisal/{appraisal}',
  entry: {
    row: 'auto-created-appraisals.list',
    route: '/salary-appraisal/automated-salary-appraisal',
  },
  summary:
    'Inspect a system-generated appraisal’s financial impact and placement transitions, then approve (with optional custom adjustments), reject, delete while pending, or review audit history.',
  audience: 'HR administrators and approvers.',
  actions: [
    {
      anchor: 'auto-created-appraisals/detail.header',
      label: 'Header & Actions',
      does: 'Shows employee name, company, policy rate, approval status badge, and workflow actions (**Approve**, **Reject**, **Delete**, **Record Audit History**) gated by backend state.',
    },
    {
      anchor: 'auto-created-appraisals/detail.financial',
      label: 'Appraisal & Financial Highlights',
      does: 'Summarizes current base salary, appraisal type, adjustment rate, delta amount, final salary, and payroll application status.',
    },
    {
      anchor: 'auto-created-appraisals/detail.profile',
      label: 'Employee Profile',
      does: 'Shows full name, employee ID, company, department, designation, and employment status.',
    },
    {
      anchor: 'auto-created-appraisals/detail.timeline',
      label: 'Timeline & Policy Details',
      does: 'Shows approval status, effective start/end dates, policy exclusion status, and created/applied timestamps.',
    },
    {
      anchor: 'auto-created-appraisals/detail.transition',
      label: 'Position & Structure Transition Comparison',
      does: 'Compares current vs proposed designation, salary structure, working location, department, and base salary side by side.',
    },
    {
      anchor: 'auto-created-appraisals/detail.approve.submit',
      label: 'Approve & Apply',
      does: 'Validates optional overrides to adjustment rate and final placement, approves the automated appraisal, and applies it immediately.',
      permission: 'approve',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Automated Salary Appraisal Details',
      caption: 'Financial summary, employee profile, policy timeline, and transition comparison.',
    },
  ],
  mask: ['auto-created-appraisals/detail.profile'],
  related: [
    'auto-created-appraisals',
    'company-salary-appraisal-settings',
    'hr-salary-appraisal',
  ],
})
