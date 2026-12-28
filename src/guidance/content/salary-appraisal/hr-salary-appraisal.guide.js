import { defineGuide } from '../../schema.js'

/**
 * Employee Promotion and Appraisals — src/app/(admin)/salary-appraisal/hr-salary-appraisal/
 */
export default defineGuide({
  key: 'hr-salary-appraisal',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'Employee Promotion and Appraisals',
  route: '/salary-appraisal/hr-salary-appraisal',
  summary:
    'Directly record and schedule HR-driven promotions, demotions, and salary changes with exact final salary, placement updates, policy exclusion toggle, and PDF/Excel reporting.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Promotion, demotion, or salary change',
      body: 'Choose **Action Type**: a **Promotion** or **Demotion** requires changing the employee’s designation (salary may change or stay equal), while a **Salary Change** requires entering a **Final Salary** that differs from the current salary. Direction (**Increment**, **Decrement**, or **No Change**) and percentage are calculated automatically. You can also attach one optional **Supporting Document** (PDF, DOC, DOCX, JPG or PNG, up to 10MB); uploading another while the record is a draft replaces it.',
    },
    {
      title: 'Draft, approval workflow, and exports',
      body: 'New HR promotions and appraisals are saved as drafts and submitted through the signatory approval chain before taking effect on **Effective From** (you can edit or delete them while permitted). Use **More Actions** in the toolbar to export filtered **PDF** or **Excel** reports or inspect **Model History**.',
    },
  ],
  actions: [
    {
      anchor: 'hr-salary-appraisal.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose HR promotion and appraisal records are listed.',
    },
    {
      anchor: 'hr-salary-appraisal.filters.employee',
      label: 'Employee filter',
      does: 'Filters records for a specific employee.',
    },
    {
      anchor: 'hr-salary-appraisal.filters.action_type',
      label: 'Action Type filter',
      does: 'Filters by Promotion, Demotion, or Salary Change.',
    },
    {
      anchor: 'hr-salary-appraisal.filters.appraisal_type',
      label: 'Salary Change filter',
      does: 'Filters by salary direction: Increment, Decrement, or No Change.',
    },
    {
      anchor: 'hr-salary-appraisal.filters.hr_salary_appraisal_status',
      label: 'Status filter',
      does: 'Filters by approval status (Draft, Pending, Approved, Rejected) or workflow status (Applied, Scheduled).',
    },
    {
      anchor: 'hr-salary-appraisal.filters.create',
      label: 'New Promotion / Appraisal',
      does: 'Opens the form to schedule a direct promotion, demotion, or salary adjustment for an employee.',
      permission: 'create',
    },
    {
      anchor: 'hr-salary-appraisal.filters.reset',
      label: 'Reset',
      does: 'Clears active filter selections.',
    },
    {
      anchor: 'hr-salary-appraisal.list',
      label: 'Promotions and appraisals list',
      does: 'Displays employee info, action type, salary direction, current salary, % change, final salary, effective period, Approval Status, and Workflow Status. Click a row to view details, submit for approval, or edit.',
    },
    {
      anchor: 'hr-salary-appraisal.list.search',
      label: 'Search',
      does: 'Finds promotion and appraisal records by employee name or ID.',
    },
    {
      anchor: 'hr-salary-appraisal.create.submit',
      label: 'Save as Draft',
      does: 'Validates and saves the promotion or salary appraisal as a draft ready to submit for approval.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-hr-appraisal',
      title: 'Record a promotion or salary appraisal',
      steps: [
        {
          anchor: 'hr-salary-appraisal.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'hr-salary-appraisal.create.submit',
          title: 'Set action type, salary, placement, and effective date',
          text: 'Select the employee, choose **Action Type** (Promotion, Demotion, or Salary Change), enter **Final Salary** and any placement updates, choose **Effective From Date**, and click **Save as Draft**.',
          result: 'The draft is saved and opens on its details page where you can submit it for approval.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Employee Promotion and Appraisals',
      caption: 'Filterable list of HR promotions, demotions, and salary appraisals with PDF/Excel export.',
    },
    {
      id: 'create',
      title: 'Create Promotion / Appraisal',
      open: ['hr-salary-appraisal.filters.create'],
    },
  ],
  related: [
    'hr-salary-appraisal/detail',
    'auto-created-appraisals',
    'company-salary-appraisal-settings',
  ],
})
