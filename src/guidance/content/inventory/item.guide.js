import { defineGuide } from '../../schema.js'

/**
 * Items — src/app/(admin)/inventory-management/item/
 */
export default defineGuide({
  key: 'item',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Items',
  route: '/inventory-management/item',
  summary:
    'Maintain the master catalogue of stock items, services, consumables, producible goods, and tools — including UOMs, batch/serial tracking, reorder thresholds, bulk status changes, cloning, and catalogue analytics.',
  audience: 'Inventory managers, procurement officers, and project planners.',
  actions: [
    {
      anchor: 'item.filters',
      label: 'Filter items',
      does: 'Filter by company, category, sub-category, active status, and item type flags (Stock, Service, Producible, Tool).',
    },
    {
      anchor: 'item.list',
      label: 'Item catalogue table',
      does: 'Displays SKU, item name, category path, base UOM, type badges, min/reorder levels, tracking flags, and row actions including Clone.',
    },
    {
      anchor: 'item.list.create',
      label: 'Create Item',
      does: 'Opens the item master modal with inline Category/Sub-Category creation, UOM defaults, type/tracking flags, stock control, and rich specifications.',
      permission: 'create',
    },
    {
      anchor: 'item.create.submit',
      label: 'Save Item',
      does: 'Validates required fields and type flags, then creates the new item record with an auto-generated SKU.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Item Master Catalogue',
      caption: 'Browse, filter, bulk upload, bulk activate/deactivate, clone, and export items.',
    },
  ],
  related: ['item/detail', 'item-category', 'item-sub-category', 'warehouse-management'],
})
