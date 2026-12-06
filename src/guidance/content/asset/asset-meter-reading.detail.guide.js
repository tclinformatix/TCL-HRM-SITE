import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset-meter-reading/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Meter Reading Details',
  route: '/asset-management/asset-meter-reading/{reading}',
  entry: {
    row: 'asset-meter-reading.list',
    route: '/asset-management/asset-meter-reading',
  },
  summary:
    'Inspect, correct, or audit an individual asset hour-meter or odometer reading.',
  audience: 'Plant operators and maintenance coordinators.',
  actions: [
    {
      anchor: 'asset-meter-reading/detail.header',
      label: 'Reading header & actions',
      does: 'Provides Edit, Delete (when unreferenced), and Audit History actions.',
    },
    {
      anchor: 'asset-meter-reading/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates meter type, numeric reading value, or source notes.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Meter Reading Details',
      caption: 'Detailed view of a recorded meter reading and its source notes.',
    },
  ],
  related: ['asset-meter-reading', 'asset-work-log'],
})
