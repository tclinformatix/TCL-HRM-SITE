import { defineGuide } from '../../schema.js'

/**
 * Employee Investment Management — src/app/(admin)/investment/employee-investment-management/
 */
export default defineGuide({
  key: 'employee-investment-management',
  version: 1,
  updated: '2026-12-02',
  module: 'Investment Management',
  title: 'Employee Investment Management',
  route: '/investment/employee-investment-management',
  summary:
    'HR administration console for recording, reviewing, tracking, and auditing employee tax-rebate investment declarations across companies.',
  audience: 'HR administrators and approvers.',
  sections: [
    {
      title: 'Recording investments for employees',
      body: 'HR users select a company and active employee, specify the fiscal year, investment type, amount, and date, and attach any supporting proof. Declarations created here are marked **Declared by HR** and start in **Draft**.',
    },
    {
      title: 'Validation and approval lifecycle',
      body: 'Amounts must be strictly positive (up to 99,999,999.99), investment dates cannot be in the future and must align with the selected fiscal year, and any maturity date must come after the investment date. Open a row to **Edit**, **Submit**, **Cancel**, or inspect model and record audit history.',
    },
  ],
  actions: [
    {
      anchor: 'employee-investment-management.filters.company',
      label: 'Company filter',
      does: 'Switches the company context whose employee investment declarations are listed.',
    },
    {
      anchor: 'employee-investment-management.filters.employee',
      label: 'Employee filter',
      does: 'Filters investment declarations by a specific employee.',
    },
    {
      anchor: 'employee-investment-management.filters.fiscal_year',
      label: 'Fiscal Year filter',
      does: 'Filters investment declarations by fiscal year.',
    },
    {
      anchor: 'employee-investment-management.filters.declaration_status',
      label: 'Declaration Status filter',
      does: 'Filters declarations by workflow status (Draft, Pending, Approved, Rejected, Cancelled).',
    },
    {
      anchor: 'employee-investment-management.filters.create',
      label: 'Create Employee Investment',
      does: 'Opens the form to declare an investment on behalf of an active employee.',
      permission: 'create',
    },
    {
      anchor: 'employee-investment-management.filters.reset',
      label: 'Reset',
      does: 'Clears all active filter criteria.',
    },
    {
      anchor: 'employee-investment-management.list',
      label: 'Employee investments list',
      does: 'Displays employee investments with type, fiscal year, amount, dates, and status. Click a row to open its details page.',
    },
    {
      anchor: 'employee-investment-management.list.search',
      label: 'Search',
      does: 'Searches declarations by employee name, employee ID, or investment attributes.',
    },
    {
      anchor: 'employee-investment-management.create.submit',
      label: 'Save Investment',
      does: 'Creates the employee investment declaration as a draft and updates the list.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'employee-investment-management.create.field.company',
      group: 'Create Employee Investment',
      label: 'Company',
      required: true,
      meaning: 'Company used to scope active employees and investment options.',
    },
    {
      anchor: 'employee-investment-management.create.field.employee',
      group: 'Create Employee Investment',
      label: 'Employee',
      required: true,
      meaning: 'Active employee associated with this investment declaration.',
    },
    {
      anchor: 'employee-investment-management.create.field.fiscal_year',
      group: 'Create Employee Investment',
      label: 'Fiscal Year',
      required: true,
      meaning: 'Tax fiscal year to which this investment declaration applies.',
    },
    {
      anchor: 'employee-investment-management.create.field.investment_type',
      group: 'Create Employee Investment',
      label: 'Investment Type',
      required: true,
      meaning: 'Eligible tax-rebate investment category.',
    },
    {
      anchor: 'employee-investment-management.create.field.investment_amount',
      group: 'Create Employee Investment',
      label: 'Investment Amount',
      required: true,
      meaning: 'Declared amount (must be greater than 0, up to 99,999,999.99).',
    },
    {
      anchor: 'employee-investment-management.create.field.investment_date',
      group: 'Create Employee Investment',
      label: 'Investment Date',
      required: true,
      meaning: 'Calendar date the investment was made (cannot be in the future and must match the fiscal year window).',
    },
    {
      anchor: 'employee-investment-management.create.field.maturity_date',
      group: 'Create Employee Investment',
      label: 'Maturity Date (Optional)',
      meaning: 'Optional maturity date; if provided, it must be after the investment date.',
    },
    {
      anchor: 'employee-investment-management.create.field.investment_description',
      group: 'Create Employee Investment',
      label: 'Investment Description (Optional)',
      meaning: 'Optional description, policy number, or audit remarks (up to 500 characters).',
    },
    {
      anchor: 'employee-investment-management.create.field.investment_document',
      group: 'Create Employee Investment',
      label: 'Supporting Document (Optional)',
      meaning: 'Optional supporting file (PDF, DOC, DOCX, PNG, JPG, up to 10 MB).',
    },
  ],
  flows: [
    {
      id: 'record-employee-investment',
      title: 'Record an employee investment',
      steps: [
        {
          anchor: 'employee-investment-management.filters.create',
          title: 'Open the creation form',
          text: 'Click **Create Employee Investment**.',
          next: 'click',
        },
        {
          anchor: 'employee-investment-management.create.field.employee',
          title: 'Choose employee and terms',
          text: 'Select the **Employee**, **Fiscal Year**, and **Investment Type**.',
        },
        {
          anchor: 'employee-investment-management.create.field.investment_amount',
          title: 'Enter amount and dates',
          text: 'Provide **Investment Amount**, **Investment Date**, and optional maturity or documentation details.',
        },
        {
          anchor: 'employee-investment-management.create.submit',
          title: 'Save investment',
          text: 'Click **Save Investment**.',
          result: 'The declaration is saved as a Draft ready for review, editing, or submission from its details view.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Employee Investment Management',
      caption: 'Company-wide list of employee tax-rebate investment declarations.',
    },
    {
      id: 'create',
      title: 'Create Employee Investment',
      open: ['employee-investment-management.filters.create'],
    },
  ],
  mask: ['employee-investment-management.list'],
  related: ['employee-investment-management/detail', 'employee-investment-request'],
})
