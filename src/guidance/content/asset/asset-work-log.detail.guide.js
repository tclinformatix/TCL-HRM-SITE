import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset-work-log/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Work Log Details',
  route: '/asset-management/asset-work-log/{log}',
  entry: {
    row: 'asset-work-log.list',
    route: '/asset-management/asset-work-log',
  },
  summary:
    'Review daily equipment runtime, start/end meter readings, project and cost center allocation, and the linked meter reading and fuel log cards.',
  audience: 'Plant supervisors and site engineers.',
  actions: [
    {
      anchor: 'asset-work-log/detail.header',
      label: 'Work log header & actions',
      does: 'Provides Edit, Delete, and Audit History controls.',
    },
    {
      anchor: 'asset-work-log/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates shift times, meter readings, assignments, and work description.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Work Log Details',
      caption: 'Work log breakdown with linked Meter Reading and Fuel Log summary cards.',
    },
  ],
  related: ['asset-work-log', 'asset-meter-reading', 'asset-fuel-log'],
})
