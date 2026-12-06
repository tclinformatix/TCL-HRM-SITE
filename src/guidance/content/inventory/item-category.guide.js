import { defineGuide } from '../../schema.js'

/**
 * Item Categories — src/app/(admin)/inventory-management/item-category/
 */
export default defineGuide({
  key: 'item-category',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Item Categories',
  route: '/inventory-management/item-category',
  summary:
    'Group inventory items by classification, default valuation method (FIFO or Weighted Average), and GL account mappings (Inventory, COGS, Adjustment, WIP, and Direct Cost).',
  audience: 'Inventory managers and finance controllers.',
  actions: [
    {
      anchor: 'item-category.filters',
      label: 'Filter categories',
      does: 'Filter by company, parent category, valuation method, or active status.',
    },
    {
      anchor: 'item-category.list',
      label: 'Categories table',
      does: 'Displays codes, valuation methods, linked GL accounts, priority, and status.',
    },
    {
      anchor: 'item-category.list.create',
      label: 'Create Category',
      does: 'Opens the modal to configure a new item category and its accounting mappings.',
      permission: 'create',
    },
    {
      anchor: 'item-category.create.submit',
      label: 'Save Category',
      does: 'Validates and saves the item category.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Item Categories Directory',
      caption: 'Configure inventory hierarchy, valuation defaults, GL mappings, and catalogue analytics.',
    },
  ],
  related: ['item-category/detail', 'item-sub-category', 'item'],
})
