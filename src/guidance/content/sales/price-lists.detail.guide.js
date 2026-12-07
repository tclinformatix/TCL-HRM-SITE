import { defineGuide } from '../../schema.js'

/**
 * Price List Details — src/app/(admin)/sales-management/price-lists/[id]/
 */
export default defineGuide({
  key: 'price-lists/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Price List Details',
  route: '/sales-management/price-lists/{id}',
  entry: {
    row: 'price-lists.list',
    route: '/sales-management/price-lists',
  },
  summary:
    'Inspect versioned item price tiers, submit drafts through ERP signatory approval, clone an approved list into a new draft version, or archive an outdated price list.',
  audience: 'Pricing managers, sales directors, and signatory approvers.',
  actions: [
    {
      anchor: 'price-lists/detail.header',
      label: 'Approval, Versioning & Archive',
      does: 'Submit editable price lists for ERP signatory approval, process Signatory actions, create a New Version from an approved list, Archive superseded lists, or delete Drafts.',
    },
    {
      anchor: 'price-lists/detail.stats',
      label: 'Version & Coverage KPI strip',
      does: 'Summarizes active version number, customer scope and kind, priority vs. currency, and item line count.',
    },
    {
      anchor: 'price-lists/detail.overview',
      label: 'Price List Overview card',
      does: 'Displays code, name, pricing kind, customer or group scope, priority, validity dates, authors, and notes.',
    },
    {
      anchor: 'price-lists/detail.lines',
      label: 'Item Price Lines table',
      does: 'Shows every sellable item, UOM, minimum quantity break, unit price, and line discount percentage.',
    },
    {
      anchor: 'price-lists/detail.versions',
      label: 'Version History table',
      does: 'Lists previous and newer versions of this price list; click any row to inspect that version.',
    },
    {
      anchor: 'price-lists/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates prices, dates, priority, or notes on an editable price list (locking scope and currency on versions > 1).',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Price List Version & Rates Workspace',
      caption: 'Detailed item pricing tiers, signatory approval status, and version lineage.',
    },
  ],
  related: [
    'price-lists',
    'customers',
    'customer-groups',
  ],
})
