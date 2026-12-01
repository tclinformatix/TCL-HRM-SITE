import { defineGuide } from '../../schema.js'

/**
 * Salary Allowance Types — src/app/(admin)/salary/salary-allowance-type/
 */
export default defineGuide({
  key: 'salary-allowance-type',
  version: 1,
  updated: '2026-12-01',
  module: 'Salary',
  title: 'Salary Allowance Types',
  route: '/salary/salary-allowance-type',
  summary:
    'Configure reusable earning components such as House Rent, Medical, or Conveyance as either a fixed monthly amount or a percentage of base salary.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'Fixed vs percentage rules',
      body: 'Choose **Fixed Amount** to pay a flat figure in BDT or **Percentage of Base Salary** (up to 100%) to scale automatically with each employee’s base pay.',
    },
    {
      title: 'Taxability and mandatory flags',
      body: 'Mark **Taxable Allowance** when the earning counts toward income tax, and **Mandatory** when every active salary structure should include it.',
    },
  ],
  actions: [
    {
      anchor: 'salary-allowance-type.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose allowance types are shown.',
    },
    {
      anchor: 'salary-allowance-type.filters.calculation_type',
      label: 'Calculation Type filter',
      does: 'Filters between Fixed Amount and Percentage of Base Salary allowances.',
    },
    {
      anchor: 'salary-allowance-type.filters.is_taxable',
      label: 'Taxable filter',
      does: 'Filters taxable vs non-taxable allowances.',
    },
    {
      anchor: 'salary-allowance-type.filters.is_mandatory',
      label: 'Mandatory filter',
      does: 'Filters mandatory vs optional allowances.',
    },
    {
      anchor: 'salary-allowance-type.filters.is_active',
      label: 'Status filter',
      does: 'Filters active vs inactive allowance types.',
    },
    {
      anchor: 'salary-allowance-type.filters.create',
      label: 'Create Allowance Type',
      does: 'Opens the form to define a new salary allowance type.',
      permission: 'create',
    },
    {
      anchor: 'salary-allowance-type.filters.reset',
      label: 'Reset',
      does: 'Clears all active filter selections.',
    },
    {
      anchor: 'salary-allowance-type.list',
      label: 'Allowance types list',
      does: 'Displays allowance code, name, calculation type, default value, tax/mandatory badges, and status. Click any row for a quick preview.',
    },
    {
      anchor: 'salary-allowance-type.list.search',
      label: 'Search',
      does: 'Searches allowance types by name or allowance code.',
    },
    {
      anchor: 'salary-allowance-type.create.submit',
      label: 'Create Allowance',
      does: 'Validates and saves the new allowance type.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-allowance-type',
      title: 'Create an allowance type',
      steps: [
        {
          anchor: 'salary-allowance-type.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'salary-allowance-type.create.submit',
          title: 'Configure rule and save',
          text: 'Choose the company, name, calculation type, default amount or percentage, and taxability/mandatory toggles, then click **Create Allowance**.',
          result: 'The allowance type becomes available for salary structures and individual assignments.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Salary Allowance Types',
      caption: 'Manage earning components by calculation mode, tax treatment, and status.',
    },
    {
      id: 'create',
      title: 'Create Salary Allowance Type',
      open: ['salary-allowance-type.filters.create'],
    },
  ],
  related: ['salary-deduction-type', 'salary-structures', 'employee-allowances'],
})
