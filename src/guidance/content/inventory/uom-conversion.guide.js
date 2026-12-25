import { defineGuide } from '../../schema.js'

/**
 * UOM Conversions — src/app/(admin)/inventory-management/uom-conversion/
 */
export default defineGuide({
  key: 'uom-conversion',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'UOM Conversions',
  route: '/inventory-management/uom-conversion',
  summary:
    'Configure fixed-factor or formula-based conversions between source and target units so purchasing, stock valuation, and site issues translate quantities accurately.',
  audience: 'Inventory administrators and procurement planners.',
  actions: [
    {
      anchor: 'uom-conversion.filters',
      label: 'Filter conversions',
      does: 'Narrow conversions by company, From UOM, or To UOM.',
    },
    {
      anchor: 'uom-conversion.list',
      label: 'Conversions table',
      does: 'Shows source/target units, conversion type, factors or forward/inverse formulas, and active state.',
    },
    {
      anchor: 'uom-conversion.list.create',
      label: 'Create Conversion',
      does: 'Opens the conversion modal with factor input or interactive formula builder and live test sandbox.',
      permission: 'create',
    },
    {
      anchor: 'uom-conversion.create.submit',
      label: 'Save Conversion',
      does: 'Validates the factor or formula expressions and saves the conversion rule.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'UOM Conversions Directory',
      caption: 'Manage factor and formula-based unit conversions.',
    },
  ],
  related: ['uom-conversion/detail', 'unit-of-measurement', 'item'],
})
