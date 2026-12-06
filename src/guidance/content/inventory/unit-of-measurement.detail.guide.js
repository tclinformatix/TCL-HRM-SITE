import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'unit-of-measurement/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'UOM Details',
  route: '/inventory-management/unit-of-measurement/{id}',
  entry: {
    row: 'unit-of-measurement.list',
    route: '/inventory-management/unit-of-measurement',
  },
  summary:
    'Inspect unit specifications and conversion usage counts, update the unit name or symbol, or view its audit trail.',
  audience: 'Inventory administrators and catalog managers.',
  actions: [
    {
      anchor: 'unit-of-measurement/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History actions for this unit of measurement.',
    },
    {
      anchor: 'unit-of-measurement/detail.edit.submit',
      label: 'Save UOM changes',
      does: 'Updates the unit name and symbol.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'UOM Specifications',
      caption: 'Unit metadata and outgoing/incoming conversion counts.',
    },
  ],
  related: ['unit-of-measurement', 'uom-conversion'],
})
