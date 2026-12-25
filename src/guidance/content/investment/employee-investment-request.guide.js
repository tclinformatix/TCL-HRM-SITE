import { defineGuide } from '../../schema.js'

/**
 * My Investment Requests — src/app/(admin)/investment/my-investment-requests/
 */
export default defineGuide({
  key: 'employee-investment-request',
  version: 1,
  updated: '2026-12-02',
  module: 'Investment Management',
  title: 'My Investment Requests',
  route: '/investment/my-investment-requests',
  summary:
    'Self-service page where an employee declares, filters, tracks, and manages personal tax-rebate investment requests through draft submission and signatory approval.',
  audience: 'Employees.',
  sections: [
    {
      title: 'Draft, submit, and approval workflow',
      body: 'New requests start in **Draft** status so you can verify your fiscal year, investment type, amount, and supporting proof before clicking **Submit** on the details page. While in Draft, you can **Edit** or **Cancel** the declaration.',
    },
    {
      title: 'Fiscal year alignment and supporting proof',
      body: 'Investment dates cannot be in the future and must fall within the chosen fiscal year or the following calendar year. When entering an optional maturity date, ensure it is after the investment date. Supporting documents accept PDF, DOC, DOCX, PNG, or JPG files up to 10 MB.',
    },
  ],
  actions: [
    {
      anchor: 'employee-investment-request.filters.fiscal_year',
      label: 'Fiscal Year filter',
      does: 'Filters your investment requests by fiscal year.',
    },
    {
      anchor: 'employee-investment-request.filters.investment_type',
      label: 'Investment Type filter',
      does: 'Filters requests by investment category.',
    },
    {
      anchor: 'employee-investment-request.filters.declaration_status',
      label: 'Declaration Status filter',
      does: 'Filters requests by workflow status (Draft, Pending, Approved, Rejected, Cancelled).',
    },
    {
      anchor: 'employee-investment-request.filters.create',
      label: 'Create Investment Request',
      does: 'Opens the form to declare a new personal tax-rebate investment.',
      permission: 'create',
    },
    {
      anchor: 'employee-investment-request.filters.reset',
      label: 'Reset',
      does: 'Clears all active filters.',
    },
    {
      anchor: 'employee-investment-request.list',
      label: 'My investment requests list',
      does: 'Lists your declared investments with type, fiscal year, amount, dates, and status. Click a row to open its details page.',
    },
    {
      anchor: 'employee-investment-request.list.search',
      label: 'Search',
      does: 'Searches your investment requests.',
    },
    {
      anchor: 'employee-investment-request.create.submit',
      label: 'Submit Request',
      does: 'Saves the investment request as a draft and refreshes the list.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'employee-investment-request.create.field.fiscal_year',
      group: 'Create Investment Request',
      label: 'Fiscal Year',
      required: true,
      meaning: 'Tax fiscal year to which this investment declaration applies.',
    },
    {
      anchor: 'employee-investment-request.create.field.investment_type',
      group: 'Create Investment Request',
      label: 'Investment Type',
      required: true,
      meaning: 'Eligible tax-rebate instrument such as DPS, Sanchayapatra, or provident investment.',
    },
    {
      anchor: 'employee-investment-request.create.field.investment_amount',
      group: 'Create Investment Request',
      label: 'Investment Amount',
      required: true,
      meaning: 'Declared investment principal amount (must be greater than 0, up to 99,999,999.99).',
    },
    {
      anchor: 'employee-investment-request.create.field.investment_date',
      group: 'Create Investment Request',
      label: 'Investment Date',
      required: true,
      meaning: 'Calendar date the investment was made (cannot be in the future and must align with the fiscal year).',
    },
    {
      anchor: 'employee-investment-request.create.field.maturity_date',
      group: 'Create Investment Request',
      label: 'Maturity Date (Optional)',
      meaning: 'Expected maturity date of the investment, if applicable; must be after the investment date.',
    },
    {
      anchor: 'employee-investment-request.create.field.investment_description',
      group: 'Create Investment Request',
      label: 'Investment Description (Optional)',
      meaning: 'Optional reference numbers, policy remarks, or notes (up to 500 characters).',
    },
    {
      anchor: 'employee-investment-request.create.field.investment_document',
      group: 'Create Investment Request',
      label: 'Supporting Document (Optional)',
      meaning: 'Optional proof such as a certificate, bank receipt, or statement (PDF, DOC, DOCX, PNG, JPG, up to 10 MB).',
    },
  ],
  flows: [
    {
      id: 'create-my-investment',
      title: 'Declare an investment request',
      steps: [
        {
          anchor: 'employee-investment-request.filters.create',
          title: 'Open the form',
          text: 'Click **Create Investment Request**.',
          next: 'click',
        },
        {
          anchor: 'employee-investment-request.create.field.fiscal_year',
          title: 'Select fiscal year and type',
          text: 'Choose the **Fiscal Year** and **Investment Type**.',
        },
        {
          anchor: 'employee-investment-request.create.field.investment_amount',
          title: 'Enter amount and dates',
          text: 'Fill in **Investment Amount**, **Investment Date**, and optionally **Maturity Date** and supporting proof.',
        },
        {
          anchor: 'employee-investment-request.create.submit',
          title: 'Save draft',
          text: 'Click **Submit Request**.',
          result: 'Your request is saved as a Draft and appears in the list so you can open its details and click **Submit**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'My Investment Requests',
      caption: 'Your declared investments across fiscal years and approval statuses.',
    },
    {
      id: 'create',
      title: 'Create Investment Request',
      open: ['employee-investment-request.filters.create'],
    },
  ],
  mask: ['employee-investment-request.list'],
  related: ['employee-investment-request/detail', 'employee-investment-management'],
})
