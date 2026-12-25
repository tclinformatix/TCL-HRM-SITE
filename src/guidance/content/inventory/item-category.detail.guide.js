import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'item-category/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Item Category Details',
  route: '/inventory-management/item-category/{id}',
  entry: {
    row: 'item-category.list',
    route: '/inventory-management/item-category',
  },
  summary:
    'Inspect category specifications and GL account mappings, update valuation defaults or accounts, and browse associated sub-categories and items.',
  audience: 'Inventory managers and finance controllers.',
  actions: [
    {
      anchor: 'item-category/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History actions for this item category.',
    },
    {
      anchor: 'item-category/detail.edit.submit',
      label: 'Save Category changes',
      does: 'Updates the category name, parent, valuation method, GL account links, priority, and status.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Category Specifications & Related Records',
      caption: 'Valuation and GL account details plus nested tables of sub-categories and items.',
    },
  ],
  related: ['item-category', 'item-sub-category', 'item'],
})
