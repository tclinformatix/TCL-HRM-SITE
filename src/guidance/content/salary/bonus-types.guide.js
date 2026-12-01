import { defineGuide } from '../../schema.js'

/**
 * Bonus Types — src/app/(admin)/salary/bonus-types/
 */
export default defineGuide({
  key: 'bonus-types',
  version: 1,
  updated: '2026-12-01',
  module: 'Salary',
  title: 'Bonus Types',
  route: '/salary/bonus-types',
  summary:
    'Define festival, performance, and recurring bonus schemes using Fixed Amount, Percentage of Salary, or Performance Based calculation rules.',
  audience: 'HR and Payroll administrators.',
  sections: [
    {
      title: 'Calculation modes',
      body: 'Choose **Fixed Amount** for a flat payout, **Percentage of Salary** (0–100%) to auto-compute from each employee’s active monthly salary, or **Performance Based** for variable awards with an optional baseline.',
    },
    {
      title: 'Tax and recurrence flags',
      body: 'Configure **Taxable Benefit** to control payroll tax withholding and **Recurring Cycle** to flag bonuses intended for periodic disbursement.',
    },
  ],
  actions: [
    {
      anchor: 'bonus-types.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose bonus types are displayed.',
    },
    {
      anchor: 'bonus-types.filters.calculation_type',
      label: 'Calculation Type filter',
      does: 'Filters between Fixed Amount, Percentage of Salary, and Performance Based bonus types.',
    },
    {
      anchor: 'bonus-types.filters.is_taxable',
      label: 'Taxable filter',
      does: 'Filters taxable vs non-taxable bonus schemes.',
    },
    {
      anchor: 'bonus-types.filters.is_recurring',
      label: 'Recurrence filter',
      does: 'Filters recurring vs one-time bonus types.',
    },
    {
      anchor: 'bonus-types.filters.is_active',
      label: 'Status filter',
      does: 'Filters active vs inactive bonus types.',
    },
    {
      anchor: 'bonus-types.filters.create',
      label: 'Create Bonus Type',
      does: 'Opens the form to define a new bonus scheme.',
      permission: 'create',
    },
    {
      anchor: 'bonus-types.filters.reset',
      label: 'Reset',
      does: 'Clears all active filters.',
    },
    {
      anchor: 'bonus-types.list',
      label: 'Bonus types list',
      does: 'Displays bonus code, name, calculation type, amount or rate, tax treatment, recurrence, and status. Click any row for a quick preview.',
    },
    {
      anchor: 'bonus-types.list.search',
      label: 'Search',
      does: 'Searches bonus types by bonus name or code.',
    },
    {
      anchor: 'bonus-types.create.submit',
      label: 'Create Bonus Type (submit)',
      does: 'Validates and saves the new bonus type.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-bonus-type',
      title: 'Create a bonus type',
      steps: [
        {
          anchor: 'bonus-types.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'bonus-types.create.submit',
          title: 'Configure calculation rule and save',
          text: 'Select the company, enter the bonus name, pick the calculation mode and amount/percentage, set tax/recurrence flags, and click **Create Bonus Type**.',
          result: 'The bonus type becomes selectable when awarding employee bonus records.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Bonus Types',
      caption: 'Manage company bonus schemes across fixed, percentage, and performance modes.',
    },
    {
      id: 'create',
      title: 'Create Bonus Type',
      open: ['bonus-types.filters.create'],
    },
  ],
  related: ['bonus-records', 'salary-structures', 'salary-allowance-type'],
})
