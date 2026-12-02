import { defineGuide } from '../../schema.js'

/**
 * My Investment Request Details — src/app/(admin)/investment/my-investment-requests/[id]/
 */
export default defineGuide({
  key: 'employee-investment-request/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Investment Management',
  title: 'My Investment Request Details',
  route: '/investment/my-investment-requests/{request}',
  entry: {
    row: 'employee-investment-request.list',
    route: '/investment/my-investment-requests',
  },
  summary:
    'Detailed view of a declared personal investment showing KPI metrics, financial terms, maturity progress, downloadable proof, signatory approval status, and draft actions.',
  audience: 'Employees.',
  actions: [
    {
      anchor: 'employee-investment-request/detail.header',
      label: 'Header',
      does: 'Shows investment type title, fiscal year and declaration date subtitle, signatory approval tracker, and **Edit**, **Submit**, **Cancel**, and **History** actions.',
    },
    {
      anchor: 'employee-investment-request/detail.stats',
      label: 'Summary KPI strip',
      does: 'Highlights investment amount, fiscal year, maturity status, and current declaration status.',
    },
    {
      anchor: 'employee-investment-request/detail.overview',
      label: 'Investment Overview & Terms',
      does: 'Lists declaration status, investment type, fiscal year, amount, dates, days to maturity, and maturity status.',
    },
    {
      anchor: 'employee-investment-request/detail.profile',
      label: 'Employee Information',
      does: 'Displays employee ID, full name, department, designation, employment status, and declaration origin.',
    },
    {
      anchor: 'employee-investment-request/detail.statement',
      label: 'Statement & Supporting Documentation',
      does: 'Shows your investment description and provides a download link for the uploaded certificate or receipt.',
    },
    {
      anchor: 'employee-investment-request/detail.edit.submit',
      label: 'Update Request',
      does: 'Saves edits to a Draft investment request.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'employee-investment-request/detail.edit.field.fiscal_year',
      group: 'Edit Investment Request',
      label: 'Fiscal Year',
      required: true,
      meaning: 'Updated fiscal year for this investment request.',
    },
    {
      anchor: 'employee-investment-request/detail.edit.field.investment_type',
      group: 'Edit Investment Request',
      label: 'Investment Type',
      required: true,
      meaning: 'Updated tax-rebate investment category.',
    },
    {
      anchor: 'employee-investment-request/detail.edit.field.investment_amount',
      group: 'Edit Investment Request',
      label: 'Investment Amount',
      required: true,
      meaning: 'Updated declared amount (must be greater than 0, up to 99,999,999.99).',
    },
    {
      anchor: 'employee-investment-request/detail.edit.field.investment_date',
      group: 'Edit Investment Request',
      label: 'Investment Date',
      required: true,
      meaning: 'Updated investment date (cannot be in the future).',
    },
    {
      anchor: 'employee-investment-request/detail.edit.field.maturity_date',
      group: 'Edit Investment Request',
      label: 'Maturity Date (Optional)',
      meaning: 'Updated optional maturity date, strictly after the investment date.',
    },
    {
      anchor: 'employee-investment-request/detail.edit.field.investment_description',
      group: 'Edit Investment Request',
      label: 'Investment Description (Optional)',
      meaning: 'Updated remarks or certificate reference notes.',
    },
    {
      anchor: 'employee-investment-request/detail.edit.field.investment_document',
      group: 'Edit Investment Request',
      label: 'Supporting Document (Optional)',
      meaning: 'Upload a replacement certificate or supporting document (PDF, DOC, DOCX, PNG, JPG, up to 10 MB).',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Investment Request Details',
      caption: 'Financial terms, maturity countdown, supporting document, and approval status.',
    },
  ],
  mask: [
    'employee-investment-request/detail.stats',
    'employee-investment-request/detail.overview',
    'employee-investment-request/detail.profile',
  ],
  related: ['employee-investment-request', 'employee-investment-management'],
})
