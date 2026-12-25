import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'work-centers',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Work Centers',
  route: '/production-management/work-centers',
  summary:
    'Define plants, production lines, machines, and labour pools with their cost center, warehouse, working calendar, capacity, and effective-dated hourly/per-unit absorption rates.',
  audience: 'Production engineers and plant controllers.',
  actions: [
    {
      anchor: 'work-centers.filters',
      label: 'Filter work centers',
      does: 'Search by code or name, or filter by work-center kind and active status.',
    },
    {
      anchor: 'work-centers.filters.erp_prod_wc_kind',
      label: 'Kind filter',
      does: 'Filters by Plant, Production line, Machine, or Labour pool.',
    },
    {
      anchor: 'work-centers.filters.erp_prod_is_active',
      label: 'Status filter',
      does: 'Filters by Active or Inactive work centers.',
    },
    {
      anchor: 'work-centers.list',
      label: 'Work centers register',
      does: 'Displays code, name, kind, parent plant, cost center, store, current total rate, and active status.',
    },
    {
      anchor: 'work-centers.list.create',
      label: 'New Work Center',
      does: 'Creates a plant, line, machine, or labour pool.',
      permission: 'create',
    },
    {
      anchor: 'work-centers.create.submit',
      label: 'Create Work Center',
      does: 'Validates name, cost center, and working days, then saves the work center.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Work Centers List',
      caption: 'Hierarchy of plant work centers and their active absorption rates.',
    },
  ],
  related: ['work-centers/detail', 'routings', 'production-configuration'],
})
