import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'item-sub-category/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Item Sub-Category Details',
  route: '/inventory-management/item-sub-category/{id}',
  entry: {
    row: 'item-sub-category.list',
    route: '/inventory-management/item-sub-category',
  },
  summary:
    'Inspect sub-category details and parent category link, rename the sub-category, and browse or create items assigned to this sub-category.',
  audience: 'Inventory administrators and catalog managers.',
  actions: [
    {
      anchor: 'item-sub-category/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History actions for this sub-category.',
    },
    {
      anchor: 'item-sub-category/detail.edit.submit',
      label: 'Save Subcategory changes',
      does: 'Updates the sub-category name.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Subcategory Specifications & Associated Items',
      caption: 'Sub-category metadata, parent category link, and paginated list of items.',
    },
  ],
  related: ['item-sub-category', 'item-category', 'item'],
})
