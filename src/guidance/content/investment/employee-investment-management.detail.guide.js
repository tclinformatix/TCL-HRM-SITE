import { defineGuide } from '../../schema.js'

/**
 * Employee Investment Details — src/app/(admin)/investment/employee-investment-management/[id]/
 */
export default defineGuide({
  key: 'employee-investment-management/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Investment Management',
  title: 'Employee Investment Details',
  route: '/investment/employee-investment-management/{investment}',
  entry: {
    row: 'employee-investment-management.list',
    route: '/investment/employee-investment-management',
  },
  summary:
    'Complete declaration view for an employee investment: employee profile, declaration origin, financial KPIs, maturity tracking, downloadable proof, signatory approval flow, and audit history.',
  audience: 'HR administrators and approvers.',
  actions: [
    {
      anchor: 'employee-investment-management/detail.header',
      label: 'Header',
      does: 'Shows employee name, investment title, signatory approval flow, and **Edit**, **Submit**, **Cancel**, and **History** actions.',
    },
    {
      anchor: 'employee-investment-management/detail.stats',
      label: 'Summary KPI strip',
      does: 'Displays investment amount, fiscal year, maturity status, and declaration status at a glance.',
    },
    {
      anchor: 'employee-investment-management/detail.profile',
      label: 'Employee Profile',
      does: 'Shows employee name, employee ID, department, designation, employment status, and declaration origin.',
    },
    {
      anchor: 'employee-investment-management/detail.overview',
      label: 'Investment Overview & Financial Terms',
      does: 'Shows declaration status, investment type, fiscal year, amount, dates, days to maturity, and maturity status.',
    },
    {
      anchor: 'employee-investment-management/detail.statement',
      label: 'Statement & Supporting Documentation',
      does: 'Displays the investment description and downloadable supporting document when provided.',
    },
    {
      anchor: 'employee-investment-management/detail.edit.submit',
      label: 'Update Investment',
      does: 'Saves edits made to an employee investment declaration.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'employee-investment-management/detail.edit.field.fiscal_year',
      group: 'Edit Employee Investment',
      label: 'Fiscal Year',
      required: true,
      meaning: 'Updated fiscal year for this employee investment.',
    },
    {
      anchor: 'employee-investment-management/detail.edit.field.investment_type',
      group: 'Edit Employee Investment',
      label: 'Investment Type',
      required: true,
      meaning: 'Updated tax-rebate investment category.',
    },
    {
      anchor: 'employee-investment-management/detail.edit.field.investment_amount',
      group: 'Edit Employee Investment',
      label: 'Investment Amount',
      required: true,
      meaning: 'Updated declared investment amount (must be greater than 0, up to 99,999,999.99).',
    },
    {
      anchor: 'employee-investment-management/detail.edit.field.investment_date',
      group: 'Edit Employee Investment',
      label: 'Investment Date',
      required: true,
      meaning: 'Updated date the investment was made (cannot be in the future).',
    },
    {
      anchor: 'employee-investment-management/detail.edit.field.maturity_date',
      group: 'Edit Employee Investment',
      label: 'Maturity Date (Optional)',
      meaning: 'Updated optional maturity date, strictly after the investment date.',
    },
    {
      anchor: 'employee-investment-management/detail.edit.field.investment_description',
      group: 'Edit Employee Investment',
      label: 'Investment Description (Optional)',
      meaning: 'Updated remarks or reference numbers.',
    },
    {
      anchor: 'employee-investment-management/detail.edit.field.investment_document',
      group: 'Edit Employee Investment',
      label: 'Supporting Document (Optional)',
      meaning: 'Optional replacement supporting certificate or receipt (PDF, DOC, DOCX, PNG, JPG, up to 10 MB).',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Employee Investment Details',
      caption: 'Employee profile, financial terms, signatory progress, and attached proof.',
    },
  ],
  mask: [
    'employee-investment-management/detail.profile',
    'employee-investment-management/detail.stats',
    'employee-investment-management/detail.overview',
  ],
  related: ['employee-investment-management', 'employee-investment-request'],
})
