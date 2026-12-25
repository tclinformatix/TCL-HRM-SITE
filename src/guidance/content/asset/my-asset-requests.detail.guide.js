import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'my-asset-requests/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'My Asset Request Details',
  route: '/asset-management/my-asset-requests/{id}',
  entry: {
    row: 'my-asset-requests.list',
    route: '/asset-management/my-asset-requests',
  },
  summary:
    'Edit draft or rejected requests, submit or resubmit into signatory approval, inspect assigned asset status, or initiate an asset return when assigned.',
  audience: 'Employees managing their submitted or drafted asset requests.',
  actions: [
    {
      anchor: 'my-asset-requests/detail.header',
      label: 'Request actions & signatory status',
      does: 'Provides Submit, Resubmit, Edit, Delete Draft, Return Asset (when assigned), and Audit History.',
    },
    {
      anchor: 'my-asset-requests/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates mutable request fields while preserving locked category and sub-category.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Asset Request Details',
      caption: 'Detailed view of an employee asset request and fulfillment assignment.',
    },
  ],
  related: ['my-asset-requests', 'my-asset-return-requests', 'all-asset-requests'],
})
