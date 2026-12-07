import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'routings',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Routings',
  route: '/production-management/routings',
  summary:
    'Define sequenced manufacturing operations, assigned work centers, setup hours, run hours per unit, and milestone operations used by BOMs and production orders.',
  audience: 'Process engineers and production planners.',
  actions: [
    {
      anchor: 'routings.filters',
      label: 'Filter routings',
      does: 'Search by code, name, or item, or filter by active status.',
    },
    {
      anchor: 'routings.filters.erp_prod_is_active',
      label: 'Status filter',
      does: 'Filters active vs inactive routings.',
    },
    {
      anchor: 'routings.list',
      label: 'Routings register',
      does: 'Shows routing code, name, restricted item, operation count, BOM usage, and status.',
    },
    {
      anchor: 'routings.list.create',
      label: 'New Routing',
      does: 'Creates a routing with sequenced work-center operations.',
      permission: 'create',
    },
    {
      anchor: 'routings.create.submit',
      label: 'Create Routing',
      does: 'Validates operation sequences and saves the new routing.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Routings List',
      caption: 'Standard manufacturing operation sequences.',
    },
  ],
  related: ['routings/detail', 'work-centers', 'bom'],
})
