import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'intercompany',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Inter-company Relations',
  route: '/sales-management/intercompany',
  summary:
    'Pair sister companies (seller customer <-> buyer vendor, due-from/due-to ledger accounts, receiving warehouse, and buyer document owner) so inter-company sales automatically mirror buyer POs, receipts, and bills.',
  audience: 'Group controllers, ERP administrators, and inter-company coordinators.',
  actions: [
    {
      anchor: 'intercompany.filters',
      label: 'Company switcher & Search',
      does: 'Select a company to view its seller/buyer inter-company relations.',
    },
    {
      anchor: 'intercompany.list',
      label: 'Relations directory',
      does: 'Lists seller/buyer company pairs, mapped sister customer/vendor records, order counts, and active status.',
    },
    {
      anchor: 'intercompany.list.create',
      label: 'Add Relation',
      does: 'Configures a new bilateral inter-company trading link between two sister companies.',
      permission: 'create',
    },
    {
      anchor: 'intercompany.create.submit',
      label: 'Create Relation',
      does: 'Validates both companies, customer/vendor accounts, receiving warehouse, and document owner.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Inter-company Relations Directory',
      caption: 'Cross-company trading setup enabling automated mirrored O2C <-> P2P transactions.',
    },
  ],
  related: ['intercompany/detail', 'sales-orders', 'sales-reports'],
})
