import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'all-asset-requests/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Request Details',
  route: '/asset-management/all-asset-requests/{request}',
  entry: {
    row: 'all-asset-requests.list',
    route: '/asset-management/all-asset-requests',
  },
  summary:
    'Inspect full asset request specifications, approve or reject through ERP Signatory layers, assign stock to approved requests, or remove an existing assignment.',
  audience: 'Asset managers, storekeepers, and signatory approvers.',
  actions: [
    {
      anchor: 'all-asset-requests/detail.header',
      label: 'Request header & signatory controls',
      does: 'Provides Signatory Approve/Reject controls, Assign Asset, Remove Assignment, and Audit History.',
    },
    {
      anchor: 'all-asset-requests/detail.assign.submit',
      label: 'Assign Asset',
      does: 'Assigns an available asset, location, expected return date, and condition notes to fulfill the request.',
      permission: 'assign',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Asset Request Details',
      caption: 'Approval workflow, justification, and assigned asset details for a single request.',
    },
  ],
  related: ['all-asset-requests', 'asset-assignment', 'all-asset-return-requests'],
})
