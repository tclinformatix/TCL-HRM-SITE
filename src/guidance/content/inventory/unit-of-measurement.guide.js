import { defineGuide } from '../../schema.js'

/**
 * Unit of Measurement — src/app/(admin)/inventory-management/unit-of-measurement/
 */
export default defineGuide({
  key: 'unit-of-measurement',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Unit of Measurement',
  route: '/inventory-management/unit-of-measurement',
  summary:
    'Define standard measurement units and symbols (such as kg, m, pcs, and bag) used across items, purchase orders, BOQs, and stock ledgers.',
  audience: 'Inventory administrators and catalog managers.',
  actions: [
    {
      anchor: 'unit-of-measurement.filters',
      label: 'Company selector',
      does: 'Switches the active company scope for viewing, bulk-uploading, and exporting UOMs.',
    },
    {
      anchor: 'unit-of-measurement.list',
      label: 'UOM directory',
      does: 'Lists every unit name and symbol registered for the company.',
    },
    {
      anchor: 'unit-of-measurement.list.create',
      label: 'Create UOM',
      does: 'Opens the modal to add a new unit of measurement.',
      permission: 'create',
    },
    {
      anchor: 'unit-of-measurement.create.submit',
      label: 'Save UOM',
      does: 'Validates and creates the UOM record.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Units of Measurement',
      caption: 'Manage units, bulk imports, exports, and audit history.',
    },
  ],
  related: ['unit-of-measurement/detail', 'uom-conversion', 'item'],
})
