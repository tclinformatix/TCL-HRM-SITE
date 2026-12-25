import { defineGuide } from '../../schema.js'

/**
 * Item Sub-Categories — src/app/(admin)/inventory-management/item-sub-category/
 */
export default defineGuide({
  key: 'item-sub-category',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Item Sub-Categories',
  route: '/inventory-management/item-sub-category',
  summary:
    'Organize items into granular sub-categories under their parent item category to drive SKU numbering, budgeting lookups, and catalogue analytics.',
  audience: 'Inventory administrators and catalog managers.',
  actions: [
    {
      anchor: 'item-sub-category.filters',
      label: 'Filter sub-categories',
      does: 'Scope sub-categories by company and parent item category.',
    },
    {
      anchor: 'item-sub-category.list',
      label: 'Sub-categories table',
      does: 'Lists sub-category codes, names, and parent category names.',
    },
    {
      anchor: 'item-sub-category.list.create',
      label: 'Create Subcategory',
      does: 'Opens the modal to create a sub-category under a parent item category.',
      permission: 'create',
    },
    {
      anchor: 'item-sub-category.create.submit',
      label: 'Save Subcategory',
      does: 'Validates and creates the sub-category record.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Item Sub-Categories Directory',
      caption: 'Manage sub-category codes, bulk uploads, exports, and parent-category hierarchy.',
    },
  ],
  related: ['item-sub-category/detail', 'item-category', 'item'],
})
