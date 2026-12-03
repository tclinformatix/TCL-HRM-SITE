import { defineGuide } from '../../schema.js'

/**
 * Salary Advance Management — src/app/(admin)/salary/salary-advance-management/
 */
export default defineGuide({
  key: 'salary-advance-management',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Advance Management',
  route: '/salary/salary-advance-management',
  summary: 'HR and Payroll hub to create, filter, monitor, batch-disburse, and analyze company-wide employee salary advances with live headroom projections, loan/outstanding adjustments, and pay-period recovery analytics.',
  audience: 'HR, Payroll, and Finance administrators.',
  sections: [
    {
      title: 'Headroom, adjustments, & early payouts',
      body: 'When raising or editing an advance, HR sees both the basic-salary cap and projected net pay for the recovery period, and can temporarily skip or adjust active loan installments or outstanding deductions to widen net pay.',
    },
    {
      title: 'Batch disbursement & payroll conversion',
      body: 'Approved advances can be batch-disbursed in one ERP voucher via **Select to Disburse**. If payroll for an advance’s recovery period is already approved before disbursement, the advance is settled via **Convert to Salary Payment** on its details page.',
    },
  ],
  actions: [
    {
      anchor: 'salary-advance-management.filters.company',
      label: 'Company filter',
      does: 'Scopes the salary advance ledger and analytics panels to a specific employing company.',
    },
    {
      anchor: 'salary-advance-management.filters.employee',
      label: 'Employee filter',
      does: 'Filters requests by an individual employee.',
    },
    {
      anchor: 'salary-advance-management.filters.status',
      label: 'Status filter',
      does: 'Filters requests by lifecycle status (Draft, Pending, Approved, Disbursed, Recovered, Converted, Rejected).',
    },
    {
      anchor: 'salary-advance-management.filters.pay_period',
      label: 'Pay Period filter',
      does: 'Scopes requests by recovery pay period and enables the **Pay Period Detail** statistics drawer.',
    },
    {
      anchor: 'salary-advance-management.filters.start_date',
      label: 'Start Date filter',
      does: 'Filters advances dated on or after the selected date.',
    },
    {
      anchor: 'salary-advance-management.filters.end_date',
      label: 'End Date filter',
      does: 'Filters advances dated on or before the selected date.',
    },
    {
      anchor: 'salary-advance-management.filters.create',
      label: 'Add Salary Advance',
      does: 'Opens the HR creation dialog with employee headroom analysis, loan adjustments, and outstanding skips.',
      permission: 'create',
    },
    {
      anchor: 'salary-advance-management.overview',
      label: 'Advance Overview',
      does: 'Toggles the company-wide borrowing dashboard charts and KPIs above the table.',
    },
    {
      anchor: 'salary-advance-management.reports',
      label: 'Reports Hub',
      does: 'Navigates to the Salary Advance Reports hub pre-scoped to the selected company.',
      permission: 'export',
    },
    {
      anchor: 'salary-advance-management.pay-period-stats',
      label: 'Pay Period Detail',
      does: 'Expands recovery totals and per-employee breakdown for the chosen Pay Period filter.',
    },
    {
      anchor: 'salary-advance-management.bulk-disburse',
      label: 'Select to Disburse',
      does: 'Activates row checkboxes on eligible approved advances for batch ERP voucher disbursement.',
      permission: 'disburse',
    },
    {
      anchor: 'salary-advance-management.list',
      label: 'Advance table',
      does: 'Lists advances with recovery progress bars and salary-conversion indicators; click any row to inspect details.',
    },
  ],
  flows: [
    {
      id: 'batch-disburse-advances',
      title: 'Batch-disburse approved advances',
      steps: [
        {
          anchor: 'salary-advance-management.filters.status',
          title: 'Filter to Approved advances',
          text: 'Filter the list to **Approved** requests ready for payout.',
        },
        {
          anchor: 'salary-advance-management.bulk-disburse',
          title: 'Select and disburse',
          text: 'Click **Select to Disburse**, check eligible rows, and submit **Disburse Selected** through the ERP voucher modal.',
          permission: 'disburse',
          result: 'Selected advances move to Disbursed with a shared ERP ledger voucher.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Salary Advance Management',
      caption: 'Filterable list, borrowing overview, pay-period recovery stats, and batch disbursement.',
    },
  ],
  related: [
    'salary-advance-management/detail',
    'salary-advance-reports',
    'salary-advance-settings',
    'emergency-advance-payout',
  ],
})
