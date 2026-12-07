import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'bom/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Bill of Material Details',
  route: '/production-management/bom/{id}',
  entry: {
    row: 'bom.list',
    route: '/production-management/bom',
  },
  summary:
    'Inspect components and co-/by-products, preview multi-level BOM explosions and rolled-up standard costs at any quantity/date, route drafts through ERP signatory approval, spawn next versions, or archive obsolete BOMs.',
  audience: 'Product engineers, cost accountants, and approvers.',
  actions: [
    {
      anchor: 'bom/detail.header',
      label: 'Approval, Versioning & Archive',
      does: 'Edit drafts, submit for signatory approval, fork an approved latest BOM into a new version, or archive.',
    },
    {
      anchor: 'bom/detail.overview',
      label: 'BOM Overview',
      does: 'Shows target item, batch quantity, routing link, validity date, main-product cost share, and approver.',
    },
    {
      anchor: 'bom/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates a Draft or Rejected BOM header, components, or co-/by-product lines.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'BOM Structure & Cost Roll-up Workspace',
      caption: 'Interactive explosion tree and conversion rollup per operation.',
    },
  ],
  related: ['bom', 'routings', 'production-orders'],
})
