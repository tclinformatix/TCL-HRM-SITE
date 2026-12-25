import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'all-asset-return-requests/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Return Request Details',
  route: '/asset-management/all-asset-return-requests/{pk}',
  entry: {
    row: 'all-asset-return-requests.list',
    route: '/asset-management/all-asset-return-requests',
  },
  summary:
    'Inspect the asset handover condition, return reason, assignment dates, and act on ERP Signatory approvals for an asset return request.',
  audience: 'Asset managers, storekeepers, and signatory approvers.',
  actions: [
    {
      anchor: 'all-asset-return-requests/detail.header',
      label: 'Return request header & signatory approvals',
      does: 'Displays ERP Signatory approval actions and opens full audit history.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Asset Return Request Details',
      caption: 'Detailed handover condition, reason, and signatory approval progress.',
    },
  ],
  related: ['all-asset-return-requests', 'asset-assignment', 'asset'],
})
