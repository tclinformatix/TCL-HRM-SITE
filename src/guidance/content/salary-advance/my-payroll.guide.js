import { defineGuide } from '../../schema.js'

/**
 * My Payroll — src/app/(admin)/salary/my-payroll/
 */
export default defineGuide({
  key: 'my-payroll',
  version: 1,
  updated: '2026-12-25',
  module: 'Salary Advance',
  title: 'My Payroll',
  route: '/salary/my-payroll',
  summary: 'Your own payslips, one row for each payroll, with totals and a history you can download.',
  audience: 'All employees.',
  sections: [
    {
      title: 'When a payslip appears',
      body: 'A payslip is listed once its payroll is **approved** or **paid**. Before that the figures can still change, so it is not shown. Payslips from before a transfer stay in the list.',
    },
  ],
  actions: [
    {
      anchor: 'my-payroll.totals',
      label: 'Totals',
      does: 'Adds up your salary, deductions, net pay, what has been paid and what is still due, for the payslips your filters leave.',
    },
    {
      anchor: 'my-payroll.table',
      label: 'Payroll history',
      does: 'Lists your payslips, newest first. Open a row to see its earnings, deductions, attendance and payments.',
    },
    {
      anchor: 'my-payroll.history',
      label: 'History PDF',
      does: 'Opens a PDF of the payslips your filters leave.',
      permission: 'export',
    },
  ],
  mask: ['my-payroll.totals', 'my-payroll.table'],
  related: ['my-advances', 'my-payroll-payment-collection'],
})
