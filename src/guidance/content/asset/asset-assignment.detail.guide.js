import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset-assignment/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Assignment Details',
  route: '/asset-management/asset-assignment/{assignment}',
  entry: {
    row: 'asset-assignment.list',
    route: '/asset-management/asset-assignment',
  },
  summary:
    'Inspect assignment dates, location, project, operator, requester, condition, and notes; edit active assignments or release the asset via Remove.',
  audience: 'Asset controllers and project site managers.',
  actions: [
    {
      anchor: 'asset-assignment/detail.header',
      label: 'Assignment header & actions',
      does: 'Displays assignment number, asset code, status badge, Edit (active only), Remove (active only), and Audit History.',
    },
    {
      anchor: 'asset-assignment/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates assignment dates, location, project, condition, and notes.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Asset Assignment Details',
      caption: 'Full view of asset custody, project allocation, and assignment notes.',
    },
  ],
  related: ['asset-assignment', 'asset'],
})
