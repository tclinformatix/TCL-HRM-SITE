import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'bom',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Bills of Material',
  route: '/production-management/bom',
  summary:
    'Author versioned multi-level BOM recipes specifying batch output quantities, scrap %, backflush vs manual issue components, routing operation bindings, co-product cost shares, and by-product recoveries.',
  audience: 'Product engineers, cost accountants, and production planners.',
  actions: [
    {
      anchor: 'bom.filters',
      label: 'Filter BOMs',
      does: 'Search by BOM code, name, or item, or filter by approval status and latest version.',
    },
    {
      anchor: 'bom.filters.erp_prod_bom_status',
      label: 'Status filter',
      does: 'Filters Draft, Pending approval, Approved, Rejected, Superseded, or Archived BOMs.',
    },
    {
      anchor: 'bom.filters.erp_prod_bom_latest',
      label: 'Latest version filter',
      does: 'Shows only the latest active/draft version per BOM code.',
    },
    {
      anchor: 'bom.list',
      label: 'BOM register',
      does: 'Lists BOM code, version, finished item, batch output, component count, routing, default flag, and status.',
    },
    {
      anchor: 'bom.list.create',
      label: 'New BOM',
      does: 'Opens the BOM composer for a producible item.',
      permission: 'create',
    },
    {
      anchor: 'bom.create.submit',
      label: 'Create BOM',
      does: 'Validates components, co-product shares, and saves a Draft BOM.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Bills of Material Register',
      caption: 'Version-controlled manufacturing recipes.',
    },
  ],
  related: ['bom/detail', 'routings', 'production-orders'],
})
