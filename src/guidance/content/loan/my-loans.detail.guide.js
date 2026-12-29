import { defineGuide } from '../../schema.js'

/**
 * My Loan Details — src/app/(admin)/loan/my-loans/[id]/
 */
export default defineGuide({
  key: 'my-loans/detail',
  version: 2,
  updated: '2026-12-27',
  module: 'Loan',
  title: 'My Loan Details',
  route: '/loan/my-loans/{loan}',
  entry: {
    row: 'my-loans.tabs',
    route: '/loan/my-loans',
  },
  summary: 'Detailed view of a single employee loan application: signatory approval progress, printable PDF application, KPI repayment totals, full loan terms, repayment schedule, and interest amortization table.',
  audience: 'Employees reviewing their own loan applications and balances.',
  actions: [
    {
      anchor: 'my-loans/detail.header',
      label: 'Header',
      does: 'Shows loan type, status badge, signatory progress, **Download Application**, and draft actions (**Edit**, **Submit**, **Delete**).',
    },
    {
      anchor: 'my-loans/detail.settle',
      label: 'Settle Loan',
      does: 'Asks to pay off all or part of this loan outside your salary.',
      permission: 'create',
    },
    {
      anchor: 'my-loans/detail.settlements',
      label: 'Loan Settlements',
      does: 'Lists the settlement requests raised on this loan, once there is one.',
    },
    {
      anchor: 'my-loans/detail.kpis',
      label: 'Loan KPI strip',
      does: 'Summarises Loan Amount, Total Repaid, Outstanding balance, and Per-Period deduction.',
    },
    {
      anchor: 'my-loans/detail.sections',
      label: 'Loan terms & metadata',
      does: 'Displays employee details, loan date, interest rate, recovery start date, and purpose or remarks.',
    },
    {
      anchor: 'my-loans/detail.tabs',
      label: 'Repayment Schedule & Interest Breakdown',
      does: 'Shows payroll recovery periods and, when interest is enabled, the installment-level amortization table.',
    },
    {
      anchor: 'my-loans/detail.edit.submit',
      label: 'Update Application',
      does: 'Saves edits to a draft loan application.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Loan Details',
      caption: 'Signatory approval status, KPI summary, loan terms, and repayment schedule.',
    },
  ],
  mask: ['my-loans/detail.kpis', 'my-loans/detail.sections'],
  related: ['my-loans', 'my-loans/settlement', 'loan-calculator'],
})
