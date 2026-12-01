import { defineGuide } from '../../schema.js'

/**
 * Loan Type Details — src/app/(admin)/loan/loan-types/[id]/
 */
export default defineGuide({
  key: 'loan-types/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Loan',
  title: 'Loan Type Details',
  route: '/loan/loan-types/{loan-type}',
  entry: {
    row: 'loan-types.list',
    route: '/loan/loan-types',
  },
  summary: 'Full specification of a loan policy including ceiling type, interest rate and method, maximum repayment tenure, multiple-loan rules, and audit history.',
  audience: 'HR and Payroll administrators.',
  actions: [
    {
      anchor: 'loan-types/detail.header',
      label: 'Header',
      does: 'Displays the loan type name, code, active status, and **Edit**, **Delete**, and **Audit History** actions.',
    },
    {
      anchor: 'loan-types/detail.stats',
      label: 'Summary KPI strip',
      does: 'Summarises maximum limit, annual interest rate, maximum repayment months, and single/multiple policy.',
    },
    {
      anchor: 'loan-types/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves updates to the loan type policy.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Loan Type Details',
      caption: 'Policy specifications, interest settings, repayment rules, and audit controls.',
    },
  ],
  related: ['loan-types', 'loan-settings', 'loan-management'],
})
