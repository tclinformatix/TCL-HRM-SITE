import { defineGuide } from '../../schema.js'

/**
 * Employee Salary Increment Management — src/app/(admin)/salary-appraisal/employee-salary-increment-management/
 */
export default defineGuide({
  key: 'employee-salary-increment-management',
  version: 1,
  updated: '2026-12-01',
  module: 'Promotion and Appraisal',
  title: 'Employee Salary Increment Management',
  route: '/salary-appraisal/employee-salary-increment-management',
  summary:
    'HR management console to view all employee-raised and HR-raised salary increment requests within your authorized companies and locations, create drafts on behalf of employees, and track signatory approval.',
  audience: 'HR administrators and approvers.',
  sections: [
    {
      title: 'Creating increments on behalf of employees',
      body: 'Select a company and an active employee to load their current base salary and placement profile. Enter the **Final Salary**; the increment amount and percentage are calculated and shown for you. The proposed placement is filled in from the employee\'s current one. Confirm the proposed placement and effective dates, and save as a **Draft** ready for signatory submission. You can also attach one optional **Supporting Document** (PDF, DOC, DOCX, JPG or PNG, up to 10MB); uploading another while the record is a draft replaces it. The employee cannot see it.',
    },
    {
      title: 'Signatory approval and payroll application',
      body: 'Once submitted from the details page, requests route through the ERP signatory engine (`salary_increment_request`). After final approval, the new salary and placement apply automatically on **Effective From**.',
    },
  ],
  actions: [
    {
      anchor: 'employee-salary-increment-management.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose salary increment requests are listed.',
    },
    {
      anchor: 'employee-salary-increment-management.filters.employee',
      label: 'Employee filter',
      does: 'Filters requests for a specific employee.',
    },
    {
      anchor: 'employee-salary-increment-management.filters.status',
      label: 'Status filter',
      does: 'Filters requests by Draft, Pending, Approved, Rejected, or Cancelled status.',
    },
    {
      anchor: 'employee-salary-increment-management.filters.create',
      label: 'New Increment',
      does: 'Opens the form to draft a salary increment request on behalf of an employee.',
      permission: 'create',
    },
    {
      anchor: 'employee-salary-increment-management.filters.reset',
      label: 'Reset',
      does: 'Clears active filter selections.',
    },
    {
      anchor: 'employee-salary-increment-management.list',
      label: 'Salary increments list',
      does: 'Lists employee profile, designation/department, current salary, increment %, final salary, effective date, payroll applied state, and workflow status. Click a row to open its details.',
    },
    {
      anchor: 'employee-salary-increment-management.list.search',
      label: 'Search',
      does: 'Searches increment requests by employee name or ID.',
    },
    {
      anchor: 'employee-salary-increment-management.create.submit',
      label: 'Submit Request',
      does: 'Creates the HR-initiated salary increment draft and opens its details page.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-hr-increment-request',
      title: 'Raise an increment request for an employee',
      steps: [
        {
          anchor: 'employee-salary-increment-management.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'employee-salary-increment-management.create.submit',
          title: 'Select employee and configure increment',
          text: 'Select the employee (wait for their current salary profile to load), enter the **Final Salary**, check the calculated increment percentage, review placement fields and effective date, then click **Submit Request**.',
          result: 'The draft opens on its details page where you can submit it to the signatory chain or edit it.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Employee Salary Increment Management',
      caption: 'HR queue of employee and HR-raised salary increment requests.',
    },
    {
      id: 'create',
      title: 'Create Salary Increment Request',
      open: ['employee-salary-increment-management.filters.create'],
    },
  ],
  related: [
    'employee-salary-increment-management/detail',
    'employee-salary-increment-request',
    'company-salary-appraisal-settings',
  ],
})
