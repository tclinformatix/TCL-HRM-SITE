import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'my-asset-return-requests/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'My Return Request Details',
  route: '/asset-management/my-asset-return-requests/{id}',
  entry: {
    row: 'my-asset-return-requests.list',
    route: '/asset-management/my-asset-return-requests',
  },
  summary:
    'Inspect handover condition and reason, edit pending/editable return details, cancel pending return requests, or view signatory approval progress.',
  audience: 'Employees tracking their submitted asset return requests.',
  actions: [
    {
      anchor: 'my-asset-return-requests/detail.header',
      label: 'Return request actions & approvals',
      does: 'Provides Edit, Delete (while Pending), Audit History, and Signatory approval progress.',
    },
    {
      anchor: 'my-asset-return-requests/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the return condition and reason while editable.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Return Request Details',
      caption: 'Detailed record of a self-service asset return request.',
    },
  ],
  related: ['my-asset-return-requests', 'my-asset-requests', 'all-asset-return-requests'],
})
