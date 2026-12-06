import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'uom-conversion/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'UOM Conversion Details',
  route: '/inventory-management/uom-conversion/{id}',
  entry: {
    row: 'uom-conversion.list',
    route: '/inventory-management/uom-conversion',
  },
  summary:
    'Inspect a unit conversion rule (factor or forward/inverse formula), adjust its calculation or active status, and review audit history.',
  audience: 'Inventory administrators and procurement planners.',
  actions: [
    {
      anchor: 'uom-conversion/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History actions for this conversion rule.',
    },
    {
      anchor: 'uom-conversion/detail.edit.submit',
      label: 'Save Conversion changes',
      does: 'Updates the conversion type, factor or formulas, and active status.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Conversion Specifications',
      caption: 'From/To UOM pairing, calculation factor or formula expressions, and status.',
    },
  ],
  related: ['uom-conversion', 'unit-of-measurement'],
})
