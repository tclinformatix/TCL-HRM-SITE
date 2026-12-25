import { defineGuide } from '../../schema.js'

/**
 * Automated Salary Appraisals — src/app/(admin)/salary-appraisal/automated-salary-appraisal/
 */
export default defineGuide({
  key: 'auto-created-appraisals',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'Automated Salary Appraisals',
  route: '/salary-appraisal/automated-salary-appraisal',
  summary:
    'Review system-generated yearly appraisals created from each company’s Salary Appraisal Settings, then approve (with optional rate or placement adjustments) or reject them.',
  audience: 'HR administrators and approvers.',
  sections: [
    {
      title: 'How automated appraisals are generated',
      body: 'On the company’s configured execution date, Nexora automatically drafts pending appraisals for eligible active employees who are not on the **Exempted Employees** list.',
    },
    {
      title: 'Approving or rejecting',
      body: 'Automated appraisals do not go through the signatory chain. Open any **Pending** record to **Approve** (optionally revising the adjustment rate or final designation, salary structure, location, and department before applying immediately) or **Reject** it.',
    },
  ],
  actions: [
    {
      anchor: 'auto-created-appraisals.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose system-generated appraisals are shown.',
    },
    {
      anchor: 'auto-created-appraisals.filters.employee',
      label: 'Employee filter',
      does: 'Narrows the queue to a specific employee.',
    },
    {
      anchor: 'auto-created-appraisals.filters.appraisal_type',
      label: 'Appraisal Type filter',
      does: 'Filters by salary adjustment direction (Increment, Decrement, No Change).',
    },
    {
      anchor: 'auto-created-appraisals.filters.approval_status',
      label: 'Approval Status filter',
      does: 'Filters by decision state: Pending, Approved, or Rejected.',
    },
    {
      anchor: 'auto-created-appraisals.filters.reset',
      label: 'Reset',
      does: 'Clears all active filters.',
    },
    {
      anchor: 'auto-created-appraisals.list',
      label: 'Automated appraisals list',
      does: 'Displays employee details, appraisal type, current salary, adjustment %, final salary, effective period, applied state, and approval status. Click any row to review and decide.',
    },
    {
      anchor: 'auto-created-appraisals.list.search',
      label: 'Search',
      does: 'Finds automated appraisal records by employee name or employee ID.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Automated Salary Appraisals',
      caption: 'Queue of policy-generated appraisals awaiting HR review and approval.',
    },
  ],
  related: [
    'auto-created-appraisals/detail',
    'company-salary-appraisal-settings',
    'hr-salary-appraisal',
  ],
})
