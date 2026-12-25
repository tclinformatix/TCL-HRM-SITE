import { defineGuide } from '../../schema.js'

/**
 * Employee Resignation Management — src/app/(admin)/offboarding/employee-resignation-management/
 */
export default defineGuide({
  key: 'employee-resignation-management',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'Employee Resignation Management',
  route: '/offboarding/employee-resignation-management',
  summary: 'HR console for creating, reviewing, tracking, and managing employee resignation requests across a company through the signatory approval workflow.',
  audience: 'HR administrators and approvers.',
  sections: [
    {
      title: 'Before you start',
      body: 'Configure at least one policy under **Resignation Policy** for the company. Only active employees without an open resignation or termination can have a new resignation created.',
    },
    {
      title: 'Approval workflow',
      body: 'Requests created here start in **Draft**. Open the request details page to **Submit** it into the ERP signatory chain, **Edit** while in Draft, or **Cancel** before approval completes.',
    },
  ],
  actions: [
    {
      anchor: 'employee-resignation-management.filters.company',
      label: 'Company filter',
      does: 'Chooses the company whose employee resignations are displayed.',
    },
    {
      anchor: 'employee-resignation-management.filters.employee',
      label: 'Employee filter',
      does: 'Filters resignations for a specific employee.',
    },
    {
      anchor: 'employee-resignation-management.filters.notice_period_type',
      label: 'Notice Period Policy filter',
      does: 'Filters resignations by the applied resignation policy.',
    },
    {
      anchor: 'employee-resignation-management.filters.status',
      label: 'Status filter',
      does: 'Filters resignations by workflow status.',
    },
    {
      anchor: 'employee-resignation-management.filters.create',
      label: 'Create Resignation Request',
      does: 'Opens the form to file a resignation on behalf of an active employee.',
      permission: 'create',
    },
    {
      anchor: 'employee-resignation-management.filters.reset',
      label: 'Reset',
      does: 'Clears active filters.',
    },
    {
      anchor: 'employee-resignation-management.list',
      label: 'Resignations list',
      does: 'Lists employee resignation records with reason, notice type, submission date, last working day, and status. Click a row to open its details page.',
    },
    {
      anchor: 'employee-resignation-management.list.search',
      label: 'Search',
      does: 'Searches resignation records by employee name or employee ID.',
    },
    {
      anchor: 'employee-resignation-management.create.submit',
      label: 'Create Resignation',
      does: 'Saves the resignation request as a draft and opens its details page.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'employee-resignation-management.create.field.company',
      group: 'Create Resignation',
      label: 'Company',
      required: true,
      meaning: 'Company used to filter active employees and resignation policies.',
    },
    {
      anchor: 'employee-resignation-management.create.field.employee',
      group: 'Create Resignation',
      label: 'Employee',
      required: true,
      meaning: 'Active employee for whom the resignation is being recorded.',
    },
    {
      anchor: 'employee-resignation-management.create.field.resignation_reason',
      group: 'Create Resignation',
      label: 'Resignation Reason',
      required: true,
      meaning: 'Primary reason for resignation. Selecting Other requires Reason Details.',
    },
    {
      anchor: 'employee-resignation-management.create.field.notice_period_type',
      group: 'Create Resignation',
      label: 'Notice Period Policy',
      required: true,
      meaning: 'Company resignation policy applied; automatically populates Notice Period (Days).',
    },
    {
      anchor: 'employee-resignation-management.create.field.reason_details',
      group: 'Create Resignation',
      label: 'Reason Details',
      meaning: 'Additional details required when Resignation Reason is Other.',
    },
    {
      anchor: 'employee-resignation-management.create.field.notice_period_start_date',
      group: 'Create Resignation',
      label: 'Notice Start Date',
      required: true,
      meaning: 'Start date of the notice period.',
    },
    {
      anchor: 'employee-resignation-management.create.field.notice_period_days',
      group: 'Create Resignation',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Number of notice days (0 to 365) used to compute Last Working Day.',
    },
    {
      anchor: 'employee-resignation-management.create.field.payment_in_lieu_amount',
      group: 'Create Resignation',
      label: 'Payment in Lieu Amount',
      meaning: 'Required compensation amount when a Payment in Lieu policy is selected.',
    },
    {
      anchor: 'employee-resignation-management.create.field.resignation_letter',
      group: 'Create Resignation',
      label: 'Resignation Letter',
      meaning: 'Optional resignation letter attachment (PDF, DOC, DOCX, JPG, JPEG, PNG up to 10 MB).',
    },
    {
      anchor: 'employee-resignation-management.create.field.employee_comments',
      group: 'Create Resignation',
      label: 'Employee Comments',
      meaning: 'Optional notes or comments.',
    },
  ],
  flows: [
    {
      id: 'create-employee-resignation',
      title: 'Record an employee resignation',
      steps: [
        {
          anchor: 'employee-resignation-management.filters.create',
          title: 'Open the form',
          text: 'Click **Create Resignation Request**.',
          next: 'click',
        },
        {
          anchor: 'employee-resignation-management.create.field.employee',
          title: 'Select the employee',
          text: 'Search and choose the active **Employee**.',
        },
        {
          anchor: 'employee-resignation-management.create.field.notice_period_type',
          title: 'Pick reason and notice policy',
          text: 'Select **Resignation Reason** and **Notice Period Policy** to auto-fill notice days.',
        },
        {
          anchor: 'employee-resignation-management.create.submit',
          title: 'Save draft',
          text: 'Click **Create Resignation**.',
          result: 'The resignation opens on its details page ready for submission.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Employee Resignation Management',
      caption: 'Filter and review all employee resignation requests for the selected company.',
    },
    {
      id: 'create',
      title: 'Create Resignation Request',
      open: ['employee-resignation-management.filters.create'],
    },
  ],
  mask: [
    'employee-resignation-management.list',
    'employee-resignation-management.create.field.employee',
  ],
  related: [
    'employee-resignation-management/detail',
    'company-resignation-policy-settings',
    'employee-resignation-request',
  ],
})
