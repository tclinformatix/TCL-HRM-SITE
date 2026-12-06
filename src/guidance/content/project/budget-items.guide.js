import { defineGuide } from '../../schema.js'

/**
 * Budget Items — src/app/(admin)/project-management/budget-management/budget-items/
 */
export default defineGuide({
  key: 'budget-items',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Budget Items',
  route: '/project-management/budget-management/budget-items',
  summary:
    'Browse all budget line items grouped by item type and category across projects, BOQ headers, BOQ items, budget headers, and versions with grand totals, bulk uploads, and exports.',
  audience: 'Quantity surveyors, procurement planners, and cost controllers.',
  actions: [
    {
      anchor: 'budget-items.list',
      label: 'Grouped Budget Items view',
      does: 'Displays budget lines grouped by item type and inventory category with SKU, planned qty, unit price, total cost, consumption, committed qty, available qty, and grand totals.',
    },
    {
      anchor: 'budget-items.filters',
      label: 'Cascading context filters',
      does: 'Narrows budget lines by company, project, BOQ header, BOQ item, budget header, and budget version.',
    },
    {
      anchor: 'budget-items.list.create',
      label: 'Add Budget Item',
      does: 'Opens the modal to choose target budget context and add a categorized inventory line item.',
      permission: 'create',
    },
    {
      anchor: 'budget-items.create.submit',
      label: 'Save Budget Item',
      does: 'Validates quantity, unit, and rate, calculates planned total cost, and saves the budget line.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'All Budget Items',
      caption: 'Grouped company-wide budget items with cascading BOQ/Budget filters, Grand Total strip, bulk upload, and exports.',
    },
  ],
  related: ['budget-management', 'budget-management/detail', 'boq-items', 'boq-management'],
})
