import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-costing',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Production Costing',
  route: '/production-management/production-costing',
  summary:
    'Monitor Completed orders awaiting WIP variance settlement alongside Closed orders whose material usage, price, conversion, and yield variances have posted to GL.',
  audience: 'Cost accountants and financial controllers.',
  actions: [
    {
      anchor: 'production-costing.filters',
      label: 'Filter costing orders',
      does: 'Search completed or closed production orders by order number or item, or filter by costing status.',
    },
    {
      anchor: 'production-costing.filters.erp_prod_costing_status',
      label: 'Costing status filter',
      does: 'Filters Completed orders (awaiting WIP close) vs Closed orders (variance posted).',
    },
    {
      anchor: 'production-costing.list',
      label: 'Costing worklist',
      does: 'Displays planned vs received quantities, frozen standard unit cost, and net adverse/favourable WIP variance; click any row to inspect Cost & Variance and Close or Reopen.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Production Costing Queue',
      caption: 'Completed and closed manufacturing orders ranked with WIP variance.',
    },
  ],
  related: ['production-orders/detail', 'production-overhead', 'production-reports'],
})
