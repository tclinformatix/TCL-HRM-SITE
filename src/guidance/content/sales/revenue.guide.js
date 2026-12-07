import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'revenue',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Revenue Accounting & Schedules',
  route: '/sales-management/revenue',
  summary:
    'Explore the posted revenue ledger grouped by source, account, customer, month, cost center, or project; monitor deferred service schedules; post or reverse month-end release/accrual runs; and inspect profit center margins.',
  audience: 'Revenue accountants, FP&A analysts, and finance controllers.',
  actions: [
    {
      anchor: 'revenue.filters',
      label: 'Company selector',
      does: 'Loads revenue ledger, schedules, month-end run readiness, and profit center P&L for the selected company.',
    },
    {
      anchor: 'revenue.filters.company',
      label: 'Company switcher',
      does: 'Changes the active company for all five revenue accounting tabs.',
    },
    {
      anchor: 'revenue.tabs',
      label: 'Revenue Accounting tabs',
      does: 'Switch between Revenue Ledger, Deferred Revenue schedules, Month-end Runs (release & accrual), Delivered Not Invoiced, and Cost/Profit Center P&L.',
    },
  ],
  screens: [
    {
      id: 'workbench',
      title: 'Revenue Workbench',
      caption: 'Revenue recognition, deferral schedules, accrual runs, and profit-center margin analysis.',
    },
  ],
  related: ['sales-invoices', 'sales-configuration', 'sales-reports'],
})
