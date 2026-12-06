import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'item/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Item Details',
  route: '/inventory-management/item/{id}',
  entry: {
    row: 'item.list',
    route: '/inventory-management/item',
  },
  summary:
    'Inspect item specifications, live warehouse stock availability, linked suppliers (with preferred supplier toggling), UOMs, UOM conversions, and batch or serial tracking registers.',
  audience: 'Inventory managers, procurement officers, and warehouse supervisors.',
  actions: [
    {
      anchor: 'item/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History actions for the item record.',
    },
    {
      anchor: 'item/detail.edit.submit',
      label: 'Save Item changes',
      does: 'Updates item attributes, UOMs, type/tracking flags, stock control thresholds, and catalogue fields.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Item Profile, Stock Position & Related Tabs',
      caption: 'Item master card, stock availability panel, and tabs for Suppliers, UOMs, Conversions, Serials, and Batches.',
    },
  ],
  related: ['item', 'item-category', 'item-sub-category', 'warehouse-management'],
})
