import { defineGuide } from '../../schema.js'

/**
 * Leave Policy Details — src/app/(admin)/leave-management/leave-policy/[id]/
 */
export default defineGuide({
  key: 'leave-policy/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Leave Management',
  title: 'Leave Policy Details',
  route: '/leave-management/leave-policy/{policy}',
  entry: {
    row: 'leave-policy.list',
    route: '/leave-management/leave-policy',
  },
  summary:
    'Complete configuration for one company leave policy: annual day allowance, carry-forward cap, special or earned accrual settings, approval workflow toggles, terms, and edit or delete actions.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'Reviewing and updating policy rules',
      body: 'Use **Edit** in the header actions to adjust days per year, carry-forward limits, earned-leave accrual settings, or approval steps. Changes apply to new leave requests; days already deducted from existing balances stay unchanged.',
    },
    {
      title: 'Approval workflow summary',
      body: 'The **Approval Workflow** card shows whether employee-submitted requests stop at the **Line Manager** and **Department Lead** before moving through location-based **Signatory Layers**. Leave created by HR skips those two manager steps.',
    },
  ],
  actions: [
    {
      anchor: 'leave-policy/detail.header',
      label: 'Header',
      does: 'Shows policy name, company subtitle, active status, and **Edit**, **Delete**, and **History** actions.',
    },
    {
      anchor: 'leave-policy/detail.stats',
      label: 'Summary KPI strip',
      does: 'Highlights days per year, carry-forward percentage, compensation status (Paid/Unpaid), and active status.',
    },
    {
      anchor: 'leave-policy/detail.general',
      label: 'General Policy Configuration',
      does: 'Lists leave type name, company, annual allocation, carry-forward limit, holiday inclusion, document upload, backdated permission, special leave, and active flags.',
    },
    {
      anchor: 'leave-policy/detail.terms',
      label: 'Terms and Conditions',
      does: 'Displays written guidelines and policy rules shown to employees when they apply (hidden if none are set).',
    },
    {
      anchor: 'leave-policy/detail.earned',
      label: 'Earned Leave & Encashment Settings',
      does: 'Displays waiting eligibility months, maximum earned balance, yearly encashment request limit, encashment percentage, and the working-day accrual ratio (shown only on earned policies).',
    },
    {
      anchor: 'leave-policy/detail.workflow',
      label: 'Approval Workflow',
      does: 'Read-only visual breakdown of whether Line Manager and Department Lead approval steps apply before signatory layers.',
    },
    {
      anchor: 'leave-policy/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the leave policy configuration.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'leave-policy/detail.edit.field.leave_type',
      group: 'Basic Information',
      label: 'Leave Type Name',
      required: true,
      meaning: 'Display name employees see when applying for this policy.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.leave_days_per_year',
      group: 'Basic Information',
      label: 'Leave Days Per Year',
      meaning: 'Annual allowance in days (0 or more; disabled when Earned Leave is enabled).',
    },
    {
      anchor: 'leave-policy/detail.edit.field.max_carry_forward_days',
      group: 'Basic Information',
      label: 'Carry Forward (%)',
      meaning: 'Percentage of unused days (0 to 100) allowed to roll into the next year.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.is_paid',
      group: 'Basic Information',
      label: 'Is Paid Leave?',
      meaning: 'Determines whether approved days under this policy are paid.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.is_active',
      group: 'Basic Information',
      label: 'Active Policy Status',
      meaning: 'Deactivating hides the policy from new applications and halts earned accrual.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.include_holidays',
      group: 'Policy Settings',
      label: 'Include Holidays & Weekends',
      meaning: 'Whether holidays and weekends inside the requested span count toward leave days.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.allow_document_upload',
      group: 'Policy Settings',
      label: 'Allow Document Upload',
      meaning: 'Allows employees to attach supporting documents such as medical notes.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.allow_previous_date',
      group: 'Policy Settings',
      label: 'Allow Backdated Date',
      meaning: 'Permits selecting start dates earlier than today.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.is_special_leave',
      group: 'Policy Settings',
      label: 'Is Special Leave?',
      meaning: 'Marks this policy as Special Leave (mutually exclusive with Earned Leave).',
    },
    {
      anchor: 'leave-policy/detail.edit.field.include_earned_leave',
      group: 'Policy Settings',
      label: 'Include Earned Leave?',
      meaning: 'Switches the policy to attendance-based accrual and enables leave encashment settings.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.employee_eligibilty',
      group: 'Earned Leave & Encashment Settings',
      label: 'Employee Eligibility (Months)',
      meaning: 'Minimum tenure in months before earned leave or encashment unlocks.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.encashment_requests_per_year',
      group: 'Earned Leave & Encashment Settings',
      label: 'Max Encashment Requests / Year',
      meaning: 'Maximum encashment requests allowed per employee each calendar year.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.number_of_days',
      group: 'Earned Leave & Encashment Settings',
      label: 'Working Days for Accrual',
      meaning: 'Number of days worked required to earn each batch of earned leave.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.leave_earned_for_number_of_days',
      group: 'Earned Leave & Encashment Settings',
      label: 'Leave Earned Days',
      meaning: 'Leave days granted after completing the configured working days.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.encashment_policy',
      group: 'Earned Leave & Encashment Settings',
      label: 'Encashment Policy (%)',
      meaning: 'Percentage of usable earned leave balance permitted for encashment (0 to 100%).',
    },
    {
      anchor: 'leave-policy/detail.edit.field.max_earned_leave_balance',
      group: 'Earned Leave & Encashment Settings',
      label: 'Max Balance Limit (Days)',
      meaning: 'Optional ceiling on accumulated earned leave days.',
    },
    {
      anchor: 'leave-policy/detail.edit.field.terms_and_conditions',
      group: 'Terms and Conditions',
      label: 'Policy Terms & Notes',
      meaning: 'Optional policy rules and notes displayed to applicants.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Leave Policy Details',
      caption: 'Configuration, earned-leave terms, and approval workflow for a policy.',
    },
  ],
  related: ['leave-policy', 'leave-signatory-layers'],
})
