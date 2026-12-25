import { defineGuide } from '../../schema.js'

/**
 * Salary Appraisal Settings — src/app/(admin)/salary-appraisal/company-salary-appraisal-settings/
 */
export default defineGuide({
  key: 'company-salary-appraisal-settings',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'Salary Appraisal Settings',
  route: '/salary-appraisal/company-salary-appraisal-settings',
  summary:
    'Configures each company’s yearly automated salary appraisal percentage, annual execution date (month and day), and exempted employees who should be skipped during policy runs.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Each company can have **one** Salary Appraisal Setting. You must configure a company’s appraisal setting before employees or HR can raise salary increment requests or run automated annual appraisals.',
    },
    {
      title: 'Annual schedule and exemptions',
      body: 'Set the **Appraisal Policy Percentage** (0–100%), **Execution Month**, and **Execution Day of Month** (validated against the calendar length of that month, up to Feb 28). Any employees listed as **Exempted** are excluded when the automated yearly task creates pending appraisals.',
    },
  ],
  actions: [
    {
      anchor: 'company-salary-appraisal-settings.filters.company',
      label: 'Company filter',
      does: 'Chooses the company whose appraisal setting is displayed.',
    },
    {
      anchor: 'company-salary-appraisal-settings.filters.create',
      label: 'Create Setting',
      does: 'Opens the form to configure an annual appraisal policy, schedule, and optional exempted employees for a company.',
      permission: 'create',
    },
    {
      anchor: 'company-salary-appraisal-settings.list',
      label: 'Appraisal settings list',
      does: 'Shows each company’s policy percentage, scheduled execution month/day, and exempted employee count. Click a row to edit the policy or manage exemptions.',
    },
    {
      anchor: 'company-salary-appraisal-settings.list.search',
      label: 'Search',
      does: 'Filters settings by company name.',
    },
    {
      anchor: 'company-salary-appraisal-settings.create.submit',
      label: 'Create Setting',
      does: 'Validates and saves the company salary appraisal setting.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-appraisal-setting',
      title: 'Configure a company appraisal policy',
      steps: [
        {
          anchor: 'company-salary-appraisal-settings.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'company-salary-appraisal-settings.create.submit',
          title: 'Set policy rate, schedule, and exemptions',
          text: 'Choose the company, enter the **Appraisal Policy Percentage**, pick the **Execution Month** and **Execution Day of Month**, optionally exempt employees, and click **Create Setting**.',
          result: 'The company appraisal policy is saved and ready for increment requests and annual policy runs.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Salary Appraisal Settings',
      caption: 'Company-level annual appraisal rate, schedule, and exemption summary.',
    },
    {
      id: 'create',
      title: 'Create Salary Appraisal Setting',
      open: ['company-salary-appraisal-settings.filters.create'],
    },
  ],
  faqs: [
    {
      q: 'Why can I only create one setting per company?',
      a: 'The automated yearly appraisal engine reads a single policy and execution date per company. To change the rate or schedule, open the existing row and click **Edit**.',
    },
    {
      q: 'Why is February limited to Day 28?',
      a: 'Because the yearly task runs on the same calendar day every year, non-leap calendar lengths are enforced so scheduled runs never skip a year.',
    },
  ],
  related: [
    'company-salary-appraisal-settings/detail',
    'auto-created-appraisals',
    'employee-salary-increment-management',
  ],
})
