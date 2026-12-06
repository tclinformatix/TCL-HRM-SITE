import { defineGuide } from '../../schema.js'

/**
 * All Asset Return Requests — src/app/(admin)/asset-management/all-asset-return-requests/
 */
export default defineGuide({
  key: 'all-asset-return-requests',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'All Asset Return Requests',
  route: '/asset-management/all-asset-return-requests',
  summary:
    'Monitor and govern employee asset return requests so returned equipment is verified and returned to idle inventory.',
  audience: 'Asset managers, storekeepers, and signatory approvers.',
  actions: [
    {
      anchor: 'all-asset-return-requests.list',
      label: 'Asset return requests table',
      does: 'Lists return requests with asset details, operator/requester info, assignment dates, and return approval status.',
    },
    {
      anchor: 'all-asset-return-requests.filters',
      label: 'Filter bar',
      does: 'Filters return requests by company, return status, category, sub-category, and specific asset assignment.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'All Asset Return Requests',
      caption: 'Company-wide return request register pending storekeeper and signatory review.',
    },
  ],
  related: [
    'all-asset-return-requests/detail',
    'asset-assignment',
    'my-asset-return-requests',
    'all-asset-requests',
  ],
})
