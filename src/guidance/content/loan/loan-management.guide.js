import { defineGuide } from '../../schema.js'

/**
 * Loan Management — src/app/(admin)/loan/loan-management/
 */
export default defineGuide({
  key: 'loan-management',
  version: 1,
  updated: '2026-12-01',
  module: 'Loan',
  title: 'Loan Management',
  route: '/loan/loan-management',
  summary: 'HR and Payroll console to create, filter, review, batch-disburse, and track employee loans across a company with portfolio overview and pay-period recovery analytics.',
  audience: 'HR, Payroll, and Finance administrators.',
  sections: [
    {
      title: 'Lifecycle & disbursement',
      body: 'Loans start in **Draft**, move through the ERP signatory approval chain once submitted, and can be disbursed individually from the details page or in batch using **Select to Disburse**.',
    },
    {
      title: 'Analytics panels',
      body: 'Toggle **Loan Overview** for company-wide KPIs and charts, or filter by a **Pay Period** and open **Pay Period Detail** to inspect scheduled vs recovered deductions per employee.',
    },
  ],
  actions: [
    {
      anchor: 'loan-management.filters.company',
      label: 'Company filter',
      does: 'Selects the employing company whose loan requests are listed.',
    },
    {
      anchor: 'loan-management.filters.employee',
      label: 'Employee filter',
      does: 'Filters loans belonging to a specific employee.',
    },
    {
      anchor: 'loan-management.filters.status',
      label: 'Status filter',
      does: 'Filters loans by status (Draft, Pending, Approved, Disbursed, Active, Completed, Rejected).',
    },
    {
      anchor: 'loan-management.filters.loan_type',
      label: 'Loan Type filter',
      does: 'Filters loans by configured loan policy.',
    },
    {
      anchor: 'loan-management.filters.pay_period',
      label: 'Pay Period filter',
      does: 'Scopes the table to a pay period and unlocks the **Pay Period Detail** analytics button.',
    },
    {
      anchor: 'loan-management.filters.start_date',
      label: 'Start Date filter',
      does: 'Filters loans dated on or after the chosen date.',
    },
    {
      anchor: 'loan-management.filters.end_date',
      label: 'End Date filter',
      does: 'Filters loans dated on or before the chosen date.',
    },
    {
      anchor: 'loan-management.filters.create',
      label: 'Add Loan',
      does: 'Opens the form to create a loan request on behalf of an employee.',
      permission: 'create',
    },
    {
      anchor: 'loan-management.filters.reset',
      label: 'Reset',
      does: 'Clears active filter selections.',
    },
    {
      anchor: 'loan-management.overview',
      label: 'Loan Overview',
      does: 'Expands the company-level loan dashboard above the table.',
    },
    {
      anchor: 'loan-management.pay-period-stats',
      label: 'Pay Period Detail',
      does: 'Expands pay-period recovery analytics when a Pay Period filter is active.',
    },
    {
      anchor: 'loan-management.list',
      label: 'Loan requests list',
      does: 'Lists loans with borrower, loan type, amount, installment info, recovery progress bar, and status. Click any row to open details.',
    },
    {
      anchor: 'loan-management.list.search',
      label: 'Search',
      does: 'Searches by employee name, employee ID, loan type name, or loan code.',
    },
    {
      anchor: 'loan-management.create.submit',
      label: 'Create Loan',
      does: 'Validates policy ceilings and saves the new loan request as a draft.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-loan-request',
      title: 'Create a loan request for an employee',
      steps: [
        {
          anchor: 'loan-management.filters.create',
          title: 'Open the create modal',
          text: 'Click **Add Loan**.',
          next: 'click',
        },
        {
          anchor: 'loan-management.create.submit',
          title: 'Fill employee, policy, amount, and schedule',
          text: 'Select the **Employee** and **Loan Type**, verify policy limits and the auto-suggested recovery start date, then click **Create Loan**.',
          result: 'The new draft loan opens ready for submission and disbursement.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Loan Management',
      caption: 'Filter, inspect overview analytics, and manage employee loans.',
    },
    {
      id: 'create',
      title: 'Create Loan Request',
      open: ['loan-management.filters.create'],
    },
  ],
  mask: ['loan-management.list'],
  related: ['loan-management/detail', 'loan-types', 'loan-repayments', 'loan-reports'],
})
