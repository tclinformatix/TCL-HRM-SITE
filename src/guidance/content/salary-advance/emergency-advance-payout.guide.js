import { defineGuide } from '../../schema.js'

/**
 * Emergency Advance & Early Payouts — src/app/(admin)/salary/emergency-advance-payouts/
 */
export default defineGuide({
  key: 'emergency-advance-payout',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Emergency Advance & Early Payouts',
  route: '/salary/emergency-advance-payouts',
  summary: 'Operational intake register for urgent pre-payday payout requests. Recording never moves money directly; each request routes cleanly through either approved payroll disbursement or a salary advance.',
  audience: 'HR, Payroll, and Finance administrators.',
  sections: [
    {
      title: 'Two routes, zero guesswork',
      body: 'Based on whether payroll for the chosen pay period is already approved, each recorded emergency need routes automatically to **Pay from Payroll** or **Raise Salary Advance** (and splits excess into an advance if above payable net salary).',
    },
    {
      title: 'Single & bulk intake',
      body: 'Record one employee (with side-by-side last salary & last advance context panels and live cap previews) or bulk-create multiple rows validated on the server before saving.',
    },
  ],
  actions: [
    {
      anchor: 'emergency-advance-payout.filters.company',
      label: 'Company filter',
      does: 'Scopes the emergency intake queue and summary KPIs to the chosen company.',
    },
    {
      anchor: 'emergency-advance-payout.filters.employee',
      label: 'Employee filter',
      does: 'Filters requests by employee.',
    },
    {
      anchor: 'emergency-advance-payout.filters.pay_period',
      label: 'Pay Period filter',
      does: 'Filters requests by target recovery/payout pay period.',
    },
    {
      anchor: 'emergency-advance-payout.filters.status',
      label: 'Status filter',
      does: 'Filters by **Unresolved**, **In Progress**, or **Resolved**.',
    },
    {
      anchor: 'emergency-advance-payout.filters.next_action',
      label: 'Next Step filter',
      does: 'Filters by what each record needs next (Pay from payroll, Raise salary advance, Disburse advance, etc.).',
    },
    {
      anchor: 'emergency-advance-payout.filters.route',
      label: 'Resolved Through filter',
      does: 'Filters by resolution route (**Payroll Disbursement** vs **Salary Advance**).',
    },
    {
      anchor: 'emergency-advance-payout.filters.create',
      label: 'Add Emergency Request',
      does: 'Opens the intake modal supporting both single-employee and bulk-row creation.',
      permission: 'create',
    },
    {
      anchor: 'emergency-advance-payout.reports',
      label: 'Reports',
      does: 'Opens the scoped Emergency Payout Register report with PDF/Excel export.',
    },
    {
      anchor: 'emergency-advance-payout.summary',
      label: 'Queue KPI strip',
      does: 'Displays live counts (**Unresolved**, **Payable Now**, **Need Advance**, **In Progress**, **Resolved**) that toggle matching list filters on click.',
    },
    {
      anchor: 'emergency-advance-payout.list',
      label: 'Emergency queue table / cards',
      does: 'Shows responsive desktop table or mobile cards with status, route, and Next Step badge.',
    },
  ],
  flows: [
    {
      id: 'triage-emergency-payouts',
      title: 'Filter actionable emergency requests',
      steps: [
        {
          anchor: 'emergency-advance-payout.summary',
          title: 'Click an actionable KPI tile',
          text: 'Click **Payable Now** or **Need Advance** in the summary strip to focus directly on records needing immediate action.',
        },
        {
          anchor: 'emergency-advance-payout.list',
          title: 'Open record to resolve',
          text: 'Click any row to open its resolution stepper and execute the single next action.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'queue',
      title: 'Emergency Advance & Early Payouts',
      caption: 'Actionable queue KPIs, route/next-step filters, and responsive intake table.',
    },
  ],
  mask: ['emergency-advance-payout.summary'],
  related: [
    'emergency-advance-payout/detail',
    'salary-advance-management',
    'employee-payroll-payment-collection-request',
  ],
})
