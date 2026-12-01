import { defineGuide } from '../../schema.js'

/**
 * My Salary Increment Requests — src/app/(admin)/salary-appraisal/employee-salary-increment-request/
 */
export default defineGuide({
  key: 'employee-salary-increment-request',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'My Salary Increment Requests',
  route: '/salary-appraisal/employee-salary-increment-request',
  summary:
    'Self-service page where an employee drafts, edits, submits, and tracks their own salary increment requests through the ERP signatory approval chain.',
  audience: 'Employees.',
  sections: [
    {
      title: 'Draft, submit, and approval',
      body: 'New requests are saved in **Draft** status so you can verify your increment percentage, proposed final salary, assignment fields, and effective date before clicking **Submit** on the details page. Once submitted, the request routes through the ERP signatory chain.',
    },
    {
      title: 'One open request at a time',
      body: 'You can hold at most one open (**Draft** or **Pending**) salary increment request at a time. Entering either **Increment Percentage** or **Proposed Final Salary** automatically calculates the other from your active base salary.',
    },
  ],
  actions: [
    {
      anchor: 'employee-salary-increment-request.filters.status',
      label: 'Status filter',
      does: 'Filters your increment requests by workflow status (Draft, Pending, Approved, Rejected, Cancelled).',
    },
    {
      anchor: 'employee-salary-increment-request.filters.create',
      label: 'New Increment Request',
      does: 'Opens the form to draft a new salary increment request with your current compensation loaded automatically.',
      permission: 'create',
    },
    {
      anchor: 'employee-salary-increment-request.filters.reset',
      label: 'Reset',
      does: 'Clears the active status filter.',
    },
    {
      anchor: 'employee-salary-increment-request.list',
      label: 'My increment requests list',
      does: 'Displays your requests with current salary, increment percentage, final salary, effective date, origin (Self or HR), and status. Click a row to open its details.',
    },
    {
      anchor: 'employee-salary-increment-request.list.search',
      label: 'Search',
      does: 'Searches your increment requests.',
    },
    {
      anchor: 'employee-salary-increment-request.create.submit',
      label: 'Submit Request',
      does: 'Saves the increment request as a draft and opens its details page.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-my-increment-request',
      title: 'Draft a salary increment request',
      steps: [
        {
          anchor: 'employee-salary-increment-request.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'employee-salary-increment-request.create.submit',
          title: 'Enter proposed increment and save draft',
          text: 'Enter either **Increment Percentage** or **Proposed Final Salary**, confirm proposed designation, structure, location, department, and **Effective From Date**, then click **Submit Request**.',
          result: 'Your draft opens on its details page, where you can edit it or click **Submit** to enter the signatory chain.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'My Salary Increment Requests',
      caption: 'Self-service list of draft, pending, approved, and closed increment requests.',
    },
    {
      id: 'create',
      title: 'Create Salary Increment Request',
      open: ['employee-salary-increment-request.filters.create'],
    },
  ],
  related: [
    'employee-salary-increment-request/detail',
    'employee-salary-increment-management',
    'company-salary-appraisal-settings',
  ],
})
