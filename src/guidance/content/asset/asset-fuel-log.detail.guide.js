import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset-fuel-log/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Fuel Log Details',
  route: '/asset-management/asset-fuel-log/{log}',
  entry: {
    row: 'asset-fuel-log.list',
    route: '/asset-management/asset-fuel-log',
  },
  summary:
    'Review fuel refill quantity, unit rate, computed total cost, supplier, slip number, and remarks, or update the entry.',
  audience: 'Fleet managers and cost controllers.',
  actions: [
    {
      anchor: 'asset-fuel-log/detail.header',
      label: 'Fuel log header & actions',
      does: 'Provides Edit, Delete (when unreferenced), and Audit History actions.',
    },
    {
      anchor: 'asset-fuel-log/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates fuel log details and recalculates total cost.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Fuel Log Details',
      caption: 'Refuel entry details with supplier, slip number, and total cost.',
    },
  ],
  related: ['asset-fuel-log', 'asset-work-log'],
})
