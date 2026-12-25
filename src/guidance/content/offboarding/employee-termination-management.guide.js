import { defineGuide } from '../../schema.js'

/**
 * Employee Termination Management — src/app/(admin)/offboarding/employee-termination-management/
 */
export default defineGuide({
  key: 'employee-termination-management',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'Employee Termination Management',
  route: '/offboarding/employee-termination-management',
  summary: 'HR console for initiating, editing, submitting, and tracking employee termination records — including notice policies, mutual settlement terms, supporting documents, and signatory approvals.',
  audience: 'HR administrators and approvers.',
  sections: [
    {
      title: 'Before you start',
      body: 'Ensure at least one policy exists under **Termination Policy** for the company. Only active employees without an open resignation or termination can be terminated.',
    },
    {
      title: 'Mutual agreement types',
      body: 'When **Termination Type** is Mutual Agreement, Early Retirement, or Voluntary Redundancy, both **Settlement Amount** and the **Mutual agreement acknowledged by employee** checkbox are required.',
    },
  ],
  actions: [
    {
      anchor: 'employee-termination-management.filters.company',
      label: 'Company filter',
      does: 'Chooses the company whose termination records are listed.',
    },
    {
      anchor: 'employee-termination-management.filters.employee',
      label: 'Employee filter',
      does: 'Filters termination records for one employee.',
    },
    {
      anchor: 'employee-termination-management.filters.termination_type',
      label: 'Termination Type filter',
      does: 'Filters records by termination type.',
    },
    {
      anchor: 'employee-termination-management.filters.termination_reason',
      label: 'Termination Reason filter',
      does: 'Filters records by termination reason.',
    },
    {
      anchor: 'employee-termination-management.filters.termination_policy',
      label: 'Notice Period Policy filter',
      does: 'Filters records by the applied termination policy.',
    },
    {
      anchor: 'employee-termination-management.filters.status',
      label: 'Status filter',
      does: 'Filters records by workflow status.',
    },
    {
      anchor: 'employee-termination-management.filters.create',
      label: 'Create Termination Record',
      does: 'Opens the form to draft a new employee termination.',
      permission: 'create',
    },
    {
      anchor: 'employee-termination-management.filters.reset',
      label: 'Reset',
      does: 'Clears all active filters.',
    },
    {
      anchor: 'employee-termination-management.list',
      label: 'Termination records list',
      does: 'Lists termination records with type, reason, initiator, dates, and status. Click a row to open its details page.',
    },
    {
      anchor: 'employee-termination-management.list.search',
      label: 'Search',
      does: 'Searches termination records by employee name or ID.',
    },
    {
      anchor: 'employee-termination-management.create.submit',
      label: 'Create Record',
      does: 'Saves the termination record as a draft and opens its details page.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'employee-termination-management.create.field.company',
      group: 'Create Termination',
      label: 'Company',
      required: true,
      meaning: 'Company used to filter active employees and termination policies.',
    },
    {
      anchor: 'employee-termination-management.create.field.employee',
      group: 'Create Termination',
      label: 'Employee',
      required: true,
      meaning: 'Active employee being terminated.',
    },
    {
      anchor: 'employee-termination-management.create.field.notice_period_type',
      group: 'Create Termination',
      label: 'Notice Period Policy',
      required: true,
      meaning: 'Company termination policy applied; selecting a policy auto-fills Notice Period (Days).',
    },
    {
      anchor: 'employee-termination-management.create.field.termination_type',
      group: 'Create Termination',
      label: 'Termination Type',
      required: true,
      meaning: 'Classification of termination (e.g. Termination by Company, Mutual Agreement, Early Retirement).',
    },
    {
      anchor: 'employee-termination-management.create.field.termination_reason',
      group: 'Create Termination',
      label: 'Termination Reason',
      required: true,
      meaning: 'Primary reason for termination. Selecting Other requires Reason Details.',
    },
    {
      anchor: 'employee-termination-management.create.field.reason_details',
      group: 'Create Termination',
      label: 'Reason Details',
      meaning: 'Specific details required when Termination Reason is Other.',
    },
    {
      anchor: 'employee-termination-management.create.field.initiated_by',
      group: 'Create Termination',
      label: 'Initiated By',
      required: true,
      meaning: 'Role or department initiating the termination.',
    },
    {
      anchor: 'employee-termination-management.create.field.notice_period_start_date',
      group: 'Create Termination',
      label: 'Notice Period Start Date',
      required: true,
      meaning: 'Start date of the termination notice period.',
    },
    {
      anchor: 'employee-termination-management.create.field.actual_notice_period_days',
      group: 'Create Termination',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Actual notice days (0 to 365) used to calculate Last Working Day and exit date.',
    },
    {
      anchor: 'employee-termination-management.create.field.payment_in_lieu_amount',
      group: 'Create Termination',
      label: 'Payment in Lieu',
      meaning: 'Optional payment in lieu of notice.',
    },
    {
      anchor: 'employee-termination-management.create.field.settlement_amount',
      group: 'Create Termination',
      label: 'Settlement Amount',
      meaning: 'Required settlement amount for mutual agreement termination types.',
    },
    {
      anchor: 'employee-termination-management.create.field.employee_agreement',
      group: 'Create Termination',
      label: 'Mutual Agreement Acknowledged',
      meaning: 'Confirmation that the employee acknowledged a mutual termination agreement.',
    },
    {
      anchor: 'employee-termination-management.create.field.employee_comments',
      group: 'Create Termination',
      label: 'Employee Comments',
      meaning: 'Optional employee remarks or notes.',
    },
    {
      anchor: 'employee-termination-management.create.field.termination_letter',
      group: 'Create Termination',
      label: 'Termination Letter',
      meaning: 'Optional termination letter file (PDF, DOC, DOCX, JPG, JPEG, PNG up to 10 MB).',
    },
    {
      anchor: 'employee-termination-management.create.field.supporting_documents',
      group: 'Create Termination',
      label: 'Supporting Documents',
      meaning: 'Optional supporting documentation (up to 10 MB).',
    },
  ],
  flows: [
    {
      id: 'create-termination-record',
      title: 'Create a termination record',
      steps: [
        {
          anchor: 'employee-termination-management.filters.create',
          title: 'Open the form',
          text: 'Click **Create Termination Record**.',
          next: 'click',
        },
        {
          anchor: 'employee-termination-management.create.field.employee',
          title: 'Choose employee and policy',
          text: 'Select the active **Employee** and **Notice Period Policy**.',
        },
        {
          anchor: 'employee-termination-management.create.field.termination_type',
          title: 'Set type and reason',
          text: 'Choose **Termination Type**, **Termination Reason**, and **Initiated By**.',
        },
        {
          anchor: 'employee-termination-management.create.submit',
          title: 'Save draft',
          text: 'Click **Create Record**.',
          result: 'The draft opens on its details page, where you can review and click **Submit**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Employee Termination Management',
      caption: 'Filter and manage all employee terminations for the selected company.',
    },
    {
      id: 'create',
      title: 'Create Termination Record',
      open: ['employee-termination-management.filters.create'],
    },
  ],
  mask: [
    'employee-termination-management.list',
    'employee-termination-management.create.field.employee',
  ],
  related: ['employee-termination-management/detail', 'company-termination-policy-settings'],
})
