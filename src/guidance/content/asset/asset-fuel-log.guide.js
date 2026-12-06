import { defineGuide } from '../../schema.js'

/**
 * Asset Fuel Logs — src/app/(admin)/asset-management/asset-fuel-log/
 */
export default defineGuide({
  key: 'asset-fuel-log',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Fuel Logs',
  route: '/asset-management/asset-fuel-log',
  summary:
    'Track fuel issues, suppliers, slip numbers, unit rates, and computed total fuel costs with collapsible grand-total and filtered-cost analytics.',
  audience: 'Fleet managers, site storekeepers, and cost controllers.',
  actions: [
    {
      anchor: 'asset-fuel-log.list',
      label: 'Fuel logs table',
      does: 'Lists fuel refills with asset code, fuel date, fuel type, quantity, rate per unit, computed total cost, and slip number.',
    },
    {
      anchor: 'asset-fuel-log.list.create',
      label: 'Create Fuel Log',
      does: 'Records a new fuel issue with supplier and slip details.',
      permission: 'create',
    },
    {
      anchor: 'asset-fuel-log.filters',
      label: 'Filter bar',
      does: 'Filters fuel entries by company, asset, fuel type, and date range.',
    },
    {
      anchor: 'asset-fuel-log.create.submit',
      label: 'Create Fuel Log',
      does: 'Saves the fuel entry and computes total cost automatically.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Asset Fuel Logs',
      caption: 'Fuel consumption register with cost analytics banner.',
    },
  ],
  related: ['asset-fuel-log/detail', 'asset-work-log', 'asset'],
})
