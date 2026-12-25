import { defineGuide } from '../../schema.js'

/**
 * Employee Early Payouts — src/app/(admin)/salary/employee-early-payouts/
 */
export default defineGuide({
  key: 'employee-payroll-payment-collection-request',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Employee Early Payouts',
  route: '/salary/employee-early-payouts',
  summary: 'HR and Finance console to create, review, track, and settle employee early salary payout requests against approved payroll runs.',
  audience: 'HR, Payroll, and Finance administrators.',
  sections: [
    {
      title: 'Cascading run -> employee filter',
      body: 'Choose an **Approved Payroll Run** first so the **Employee** filter only lists employees who belong to that payroll run and avoids redundant queries.',
    },
  ],
  actions: [
    {
      anchor: 'employee-payroll-payment-collection-request.filters.company',
      label: 'Company filter',
      does: 'Scopes early payout requests to the selected company.',
    },
    {
      anchor: 'employee-payroll-payment-collection-request.filters.payroll_run',
      label: 'Payroll Run filter',
      does: 'Filters requests by payroll run and unlocks the dependent **Employee** filter.',
    },
    {
      anchor: 'employee-payroll-payment-collection-request.filters.employee',
      label: 'Employee filter',
      does: 'Filters requests for an employee within the selected payroll run.',
    },
    {
      anchor: 'employee-payroll-payment-collection-request.filters.status',
      label: 'Status filter',
      does: 'Filters requests by lifecycle state.',
    },
    {
      anchor: 'employee-payroll-payment-collection-request.filters.create',
      label: 'Add Early Payout Request',
      does: 'Opens the HR request modal with cascading Payroll Run -> Eligible Employee selection.',
      permission: 'create',
    },
    {
      anchor: 'employee-payroll-payment-collection-request.list',
      label: 'Requests list',
      does: 'Displays employee, payroll run / pay period, amount, reason, status, and creation date. Click any row to open details.',
    },
    {
      anchor: 'employee-payroll-payment-collection-request.create.field.payroll_run',
      label: 'Approved Payroll Run',
      does: 'Picks the approved run containing payable employee salary balances.',
      permission: 'create',
    },
    {
      anchor: 'employee-payroll-payment-collection-request.create.field.employee',
      label: 'Eligible Employee',
      does: 'Server-searched picker of employees eligible inside the chosen payroll run.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-hr-early-payout',
      title: 'Raise an early payout request for an employee',
      steps: [
        {
          anchor: 'employee-payroll-payment-collection-request.filters.create',
          title: 'Open modal',
          text: 'Click **Add Early Payout Request**.',
          permission: 'create',
        },
        {
          anchor: 'employee-payroll-payment-collection-request.create.field.payroll_run',
          title: 'Select run and employee',
          text: 'Choose the **Approved Payroll Run**, select the **Eligible Employee**, enter the reason, and submit.',
          result: 'Opens the new Early Payout details page ready for submission or payout.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Employee Early Payouts',
      caption: 'HR list of early payout requests scoped by company, payroll run, employee, and status.',
    },
  ],
  related: [
    'employee-payroll-payment-collection-request/detail',
    'payroll-payment-collection-settings',
    'salary-advance-management',
  ],
})
