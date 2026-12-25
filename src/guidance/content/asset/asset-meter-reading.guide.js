import { defineGuide } from '../../schema.js'

/**
 * Asset Meter Readings — src/app/(admin)/asset-management/asset-meter-reading/
 */
export default defineGuide({
  key: 'asset-meter-reading',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Meter Readings',
  route: '/asset-management/asset-meter-reading',
  summary:
    'Record hour-meter and odometer readings for equipment with meter tracking enabled to drive work logs and hour-based maintenance schedules.',
  audience: 'Plant operators, fleet supervisors, and maintenance coordinators.',
  actions: [
    {
      anchor: 'asset-meter-reading.list',
      label: 'Meter readings table',
      does: 'Lists recorded readings with asset details, meter type, numeric reading value, and timestamp.',
    },
    {
      anchor: 'asset-meter-reading.list.create',
      label: 'Create Reading',
      does: 'Logs a new Hour Meter or Odometer reading for an eligible asset.',
      permission: 'create',
    },
    {
      anchor: 'asset-meter-reading.filters',
      label: 'Filter bar',
      does: 'Filters readings by company, asset, meter type, and date range.',
    },
    {
      anchor: 'asset-meter-reading.create.submit',
      label: 'Create Reading',
      does: 'Saves the meter reading entry.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Asset Meter Readings',
      caption: 'Hour-meter and odometer reading register for machinery and vehicles.',
    },
  ],
  related: ['asset-meter-reading/detail', 'asset-work-log', 'asset'],
})
