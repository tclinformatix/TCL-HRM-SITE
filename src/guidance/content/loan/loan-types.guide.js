import { defineGuide } from '../../schema.js'

/**
 * Loan Types — src/app/(admin)/loan/loan-types/
 */
export default defineGuide({
  key: 'loan-types',
  version: 1,
  updated: '2026-12-01',
  module: 'Loan',
  title: 'Loan Types',
  route: '/loan/loan-types',
  summary: 'Define company loan schemes with maximum amount or salary-percentage ceilings, annual interest rate and method, maximum repayment tenure, and multiple-loan policies.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'Policy ceilings',
      body: 'Each loan type sets either a **Fixed Amount** ceiling or a **Percentage of Salary** ceiling, alongside the maximum repayment period in months. Loan applications enforce these ceilings automatically.',
    },
    {
      title: 'Interest and concurrency',
      body: 'Choose **Flat Rate** or **Reducing Balance** interest and toggle **Allow Multiple Loans** to control whether an employee can hold more than one active loan of the same type.',
    },
  ],
  actions: [
    {
      anchor: 'loan-types.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose loan types are listed.',
    },
    {
      anchor: 'loan-types.filters.repayment_type',
      label: 'Repayment Type filter',
      does: 'Filters loan types by repayment schedule cadence (Monthly, Quarterly, Lump Sum, Salary Deduction).',
    },
    {
      anchor: 'loan-types.filters.max_loan_calculation_type',
      label: 'Limit Type filter',
      does: 'Filters between Fixed Amount and Percentage of Salary policies.',
    },
    {
      anchor: 'loan-types.filters.interest_method',
      label: 'Interest Method filter',
      does: 'Filters loan types by Flat Rate or Reducing Balance interest.',
    },
    {
      anchor: 'loan-types.filters.allow_multiple',
      label: 'Multiple Loans filter',
      does: 'Filters policies allowing multiple concurrent loans vs single-only.',
    },
    {
      anchor: 'loan-types.filters.is_active',
      label: 'Status filter',
      does: 'Filters active vs inactive loan types.',
    },
    {
      anchor: 'loan-types.filters.create',
      label: 'Add Loan Type',
      does: 'Opens the form to create a new loan type for the selected company.',
      permission: 'create',
    },
    {
      anchor: 'loan-types.filters.reset',
      label: 'Reset',
      does: 'Clears all active filter selections.',
    },
    {
      anchor: 'loan-types.list',
      label: 'Loan types list',
      does: 'Displays configured loan types with auto-generated code, ceiling, interest rate, max tenure, and status. Click any row to open its details page.',
    },
    {
      anchor: 'loan-types.list.search',
      label: 'Search',
      does: 'Searches loan types by name or loan code.',
    },
    {
      anchor: 'loan-types.create.submit',
      label: 'Create Loan Type',
      does: 'Validates and saves the new loan type.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-loan-type',
      title: 'Create a loan type',
      steps: [
        {
          anchor: 'loan-types.filters.create',
          title: 'Open the create modal',
          text: 'Click **Add Loan Type**.',
          next: 'click',
        },
        {
          anchor: 'loan-types.create.submit',
          title: 'Complete policy details and save',
          text: 'Enter the loan name, maximum limit, interest rate, max repayment period, and switches, then click **Create Loan Type**.',
          result: 'The loan type appears in the table with an auto-generated code.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Loan Types',
      caption: 'Filter and manage configured loan policies per company.',
    },
    {
      id: 'create',
      title: 'Create Loan Type',
      open: ['loan-types.filters.create'],
    },
  ],
  related: ['loan-types/detail', 'loan-settings', 'loan-management'],
})
