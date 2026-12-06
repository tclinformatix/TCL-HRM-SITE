import { defineGuide } from '../../schema.js'

/**
 * Asset Work Logs — src/app/(admin)/asset-management/asset-work-log/
 */
export default defineGuide({
  key: 'asset-work-log',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Work Logs',
  route: '/asset-management/asset-work-log',
  summary:
    'Capture daily machine runtime, start/end meter readings, project and cost-center allocation, and linked meter and fuel records with run-hours analytics.',
  audience: 'Plant supervisors, site engineers, and equipment operators.',
  sections: [
    {
      title: 'Linked meter and fuel readings',
      body: 'Every work log links to an existing **Meter Reading** and **Fuel Log** for the chosen asset. If none exists yet, use the inline **Add New** button directly inside the Create Work Log modal without losing your work-log inputs.',
    },
  ],
  actions: [
    {
      anchor: 'asset-work-log.list',
      label: 'Work logs table',
      does: 'Lists machine shifts with date, start/end time, computed run hours, project, operator, and cost center.',
    },
    {
      anchor: 'asset-work-log.list.create',
      label: 'Create Work Log',
      does: 'Opens the work log form with live run-hours computation and inline meter/fuel creation.',
      permission: 'create',
    },
    {
      anchor: 'asset-work-log.filters',
      label: 'Filter bar',
      does: 'Filters work logs by company, asset, project, operator, and work date range.',
    },
    {
      anchor: 'asset-work-log.create.submit',
      label: 'Create Work Log',
      does: 'Saves the work log and recalculates grand and filtered run hours.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Asset Work Logs',
      caption: 'Equipment runtime log with shift duration computation and run-hours summary.',
    },
  ],
  related: ['asset-work-log/detail', 'asset-meter-reading', 'asset-fuel-log', 'asset'],
})
