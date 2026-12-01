import { defineGuide } from '../../schema.js'

/**
 * My Resignation Requests — src/app/(admin)/offboarding/my-resignation-requests/
 */
export default defineGuide({
  key: 'employee-resignation-request',
  version: 1,
  updated: '2026-11-30',
  module: 'Employee Offboarding',
  title: 'My Resignation Requests',
  route: '/offboarding/my-resignation-requests',
  summary: 'Self-service page where an employee drafts, submits, tracks, or withdraws their own resignation request and sees their calculated last working day.',
  audience: 'Employees.',
  sections: [
    {
      title: 'Draft, submit, and approval',
      body: 'New requests start in **Draft** status so you can review your dates, notice period, and resignation letter before clicking **Submit** on the details page. Once submitted, the request routes through the ERP signatory approval chain.',
    },
    {
      title: 'Last working day and exit date',
      body: 'Picking a **Notice Period Policy** automatically fills the standard notice days and previews both your **Last Working Day** and the date your employment status becomes Resigned.',
    },
  ],
  actions: [
    {
      anchor: 'employee-resignation-request.filters.status',
      label: 'Status filter',
      does: 'Filters your resignation requests by workflow status (Draft, Pending, Approved, Rejected, Cancelled).',
    },
    {
      anchor: 'employee-resignation-request.filters.create',
      label: 'Create Resignation Request',
      does: 'Opens the form to draft a new resignation request.',
      permission: 'create',
    },
    {
      anchor: 'employee-resignation-request.filters.reset',
      label: 'Reset',
      does: 'Clears the active status filter.',
    },
    {
      anchor: 'employee-resignation-request.list',
      label: 'My resignation requests list',
      does: 'Shows your resignation requests with reason, notice policy, dates, and status. Click a row to open its details and submit or edit a draft.',
    },
    {
      anchor: 'employee-resignation-request.list.search',
      label: 'Search',
      does: 'Searches your resignation requests.',
    },
    {
      anchor: 'employee-resignation-request.create.submit',
      label: 'Create Resignation',
      does: 'Saves the resignation request as a draft and opens its details page.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'employee-resignation-request.create.field.resignation_reason',
      group: 'Create Resignation',
      label: 'Resignation Reason',
      required: true,
      meaning: 'Primary reason for resigning. Choosing “Other” requires filling in Reason Details.',
    },
    {
      anchor: 'employee-resignation-request.create.field.notice_period_type',
      group: 'Create Resignation',
      label: 'Notice Period Policy',
      required: true,
      meaning: 'Company resignation policy applied to this request. Selecting a policy fills the default notice days.',
    },
    {
      anchor: 'employee-resignation-request.create.field.reason_details',
      group: 'Create Resignation',
      label: 'Reason Details',
      meaning: 'Detailed explanation required when Resignation Reason is Other.',
    },
    {
      anchor: 'employee-resignation-request.create.field.notice_period_start_date',
      group: 'Create Resignation',
      label: 'Notice Start Date',
      required: true,
      meaning: 'First day of the notice period (today or later).',
    },
    {
      anchor: 'employee-resignation-request.create.field.notice_period_days',
      group: 'Create Resignation',
      label: 'Notice Period (Days)',
      required: true,
      meaning: 'Number of notice days (0 to 365) used to calculate your last working day.',
    },
    {
      anchor: 'employee-resignation-request.create.field.payment_in_lieu_amount',
      group: 'Create Resignation',
      label: 'Payment in Lieu Amount',
      meaning: 'Required compensation amount when selecting a Payment in Lieu policy.',
    },
    {
      anchor: 'employee-resignation-request.create.field.resignation_letter',
      group: 'Create Resignation',
      label: 'Resignation Letter',
      meaning: 'Optional signed resignation letter (PDF, DOC, DOCX, JPG, JPEG, or PNG, up to 10 MB).',
    },
    {
      anchor: 'employee-resignation-request.create.field.employee_comments',
      group: 'Create Resignation',
      label: 'Employee Comments',
      meaning: 'Optional notes or handover comments for HR and approvers.',
    },
  ],
  flows: [
    {
      id: 'submit-my-resignation',
      title: 'Draft a resignation request',
      steps: [
        {
          anchor: 'employee-resignation-request.filters.create',
          title: 'Open the form',
          text: 'Click **Create Resignation Request**.',
          next: 'click',
        },
        {
          anchor: 'employee-resignation-request.create.field.resignation_reason',
          title: 'Pick your reason and policy',
          text: 'Select **Resignation Reason** and **Notice Period Policy**.',
        },
        {
          anchor: 'employee-resignation-request.create.field.notice_period_start_date',
          title: 'Confirm dates',
          text: 'Review **Notice Start Date**, **Notice Period (Days)**, and the calculated last working day.',
        },
        {
          anchor: 'employee-resignation-request.create.submit',
          title: 'Save draft',
          text: 'Click **Create Resignation**.',
          result: 'Your draft opens on its details page, where you can review and click **Submit**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'My Resignation Requests',
      caption: 'Your draft, pending, and completed resignation requests.',
    },
    {
      id: 'create',
      title: 'Create Resignation Request',
      open: ['employee-resignation-request.filters.create'],
    },
  ],
  related: ['employee-resignation-request/detail', 'company-resignation-policy-settings'],
})
