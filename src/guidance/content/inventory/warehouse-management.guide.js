import { defineGuide } from '../../schema.js'

/**
 * Warehouse Management — src/app/(admin)/inventory-management/warehouse-management/
 */
export default defineGuide({
  key: 'warehouse-management',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Warehouse Management',
  route: '/inventory-management/warehouse-management',
  summary:
    'Configure central warehouses and site stores linked to projects and cost centers, review company-wide inventory KPIs, and drill into per-warehouse insights and bin locations.',
  audience: 'Warehouse managers, storekeepers, and operations leads.',
  actions: [
    {
      anchor: 'warehouse-management.filters',
      label: 'Filter warehouses',
      does: 'Filter warehouses by company, warehouse type, project, cost center, or active status.',
    },
    {
      anchor: 'warehouse-management.list',
      label: 'Warehouses directory',
      does: 'Lists warehouse codes, names, types, linked projects, cost centers, bin counts, and status.',
    },
    {
      anchor: 'warehouse-management.list.create',
      label: 'Create Warehouse',
      does: 'Opens the modal to register a new warehouse or site store under a project.',
      permission: 'create',
    },
    {
      anchor: 'warehouse-management.create.submit',
      label: 'Save Warehouse',
      does: 'Validates and creates the warehouse record.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Warehouses Directory & Overview',
      caption: 'Toggle the collapsible Inventory Overview dashboard or manage warehouse master records.',
    },
  ],
  related: ['warehouse-management/detail', 'item', 'inventory-reports'],
})
