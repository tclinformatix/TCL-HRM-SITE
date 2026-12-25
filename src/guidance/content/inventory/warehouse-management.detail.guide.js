import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'warehouse-management/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Warehouse Details',
  route: '/inventory-management/warehouse-management/{id}',
  entry: {
    row: 'warehouse-management.list',
    route: '/inventory-management/warehouse-management',
  },
  summary:
    'Inspect warehouse specifications, monitor real-time warehouse KPIs (stock value, status split, bin utilization, low-stock and quarantine alerts, recent movements), and manage bin locations.',
  audience: 'Warehouse managers, storekeepers, and operations leads.',
  actions: [
    {
      anchor: 'warehouse-management/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History controls for this warehouse.',
    },
    {
      anchor: 'warehouse-management/detail.edit.submit',
      label: 'Save Warehouse changes',
      does: 'Updates the warehouse name, type, project, cost center, address, and active status.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Warehouse Specifications, Insights & Bin Locations',
      caption: 'Warehouse profile, live KPI dashboard, and embedded bin locations directory.',
    },
  ],
  related: ['warehouse-management', 'item', 'inventory-reports'],
})
