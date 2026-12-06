import { defineGuide } from '../../schema.js'

/**
 * All Asset Requests — src/app/(admin)/asset-management/all-asset-requests/
 */
export default defineGuide({
  key: 'all-asset-requests',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'All Asset Requests',
  route: '/asset-management/all-asset-requests',
  summary:
    'Review employee and project asset requests across your company, track approval status, and assign available stock to approved requests.',
  audience: 'Asset managers, storekeepers, and department approvers.',
  actions: [
    {
      anchor: 'all-asset-requests.list',
      label: 'Asset requests table',
      does: 'Lists asset requests with requester details, request type, project, category, quantity, required date, approval status, and assignment status.',
    },
    {
      anchor: 'all-asset-requests.filters',
      label: 'Filter bar',
      does: 'Filters requests by company, approval status, request type, duration type, category, sub-category, and project.',
    },
    {
      anchor: 'all-asset-requests.assign.submit',
      label: 'Assign Asset',
      does: 'Allocates an idle asset from stock to fulfill an approved asset request.',
      permission: 'assign',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'All Asset Requests',
      caption: 'Central governance queue for asset requests and stock fulfillment.',
    },
  ],
  related: ['all-asset-requests/detail', 'asset-assignment', 'asset', 'my-asset-requests'],
})
