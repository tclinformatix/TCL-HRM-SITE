import { defineGuide } from '../../schema.js'

/**
 * Adjustment Reason Accounts — src/app/(admin)/inventory-management/adjustment-reason-accounts/
 */
export default defineGuide({
  key: 'adjustment-reason-accounts',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Adjustment Reason Accounts',
  route: '/inventory-management/adjustment-reason-accounts',
  summary:
    'Map each stock-adjustment reason (such as Damage, Theft, Expiry, or Found Stock) to its dedicated GL gain/loss account; unmapped reasons automatically fall back to the item category adjustment account.',
  audience: 'Finance controllers and inventory accountants.',
  actions: [
    {
      anchor: 'adjustment-reason-accounts.filters',
      label: 'Company selector',
      does: 'Selects which company chart of accounts and reason mappings are displayed.',
    },
    {
      anchor: 'adjustment-reason-accounts.list',
      label: 'Reason → GL Account table',
      does: 'Shows every stock adjustment reason alongside its mapped GL account or category fallback status.',
    },
    {
      anchor: 'adjustment-reason-accounts.edit.submit',
      label: 'Save reason mapping',
      does: 'Links or updates the GL gain/loss account and active toggle for the selected adjustment reason.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Reason Account Configuration',
      caption: 'Route gain/loss postings per stock adjustment reason code.',
    },
  ],
  related: ['item-category', 'stock-adjustment'],
})
