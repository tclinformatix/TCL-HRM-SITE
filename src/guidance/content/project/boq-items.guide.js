import { defineGuide } from '../../schema.js'

/**
 * BOQ Items — src/app/(admin)/project-management/boq-management/boq-items/
 */
export default defineGuide({
  key: 'boq-items',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'BOQ Items',
  route: '/project-management/boq-management/boq-items',
  summary:
    'Company-wide directory of BOQ line items across projects, BOQ headers, work types, and WBS nodes with PDF statement exports, bulk upload, and one-click budget creation.',
  audience: 'Quantity surveyors, project engineers, and cost estimators.',
  actions: [
    {
      anchor: 'boq-items.list',
      label: 'BOQ Items table',
      does: 'Lists BOQ line items with code, name, parent BOQ header link, WBS code, unit, quantity, rate, estimated cost, and budget navigation.',
    },
    {
      anchor: 'boq-items.filters',
      label: 'Cascading filters',
      does: 'Filters BOQ items by company, project, BOQ header, work type, and work breakdown.',
    },
    {
      anchor: 'boq-items.list.create',
      label: 'Add BOQ Item',
      does: 'Opens the BOQ Item modal with interactive WBS tree explorer, inline Work Type and Unit creation, and live estimated cost.',
      permission: 'create',
    },
    {
      anchor: 'boq-items.create.submit',
      label: 'Save BOQ Item',
      does: 'Validates quantities and rates to 3 decimals and saves the BOQ line item.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'All BOQ Items',
      caption: 'Cross-project BOQ line items with cascading filters, PDF statement downloads, bulk upload, and budget shortcuts.',
    },
  ],
  related: ['boq-management', 'boq-management/detail', 'work-breakdown', 'budget-management'],
})
