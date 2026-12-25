import { defineGuide } from '../../schema.js'

/**
 * My Asset Requests — src/app/(admin)/asset-management/my-asset-requests/
 */
export default defineGuide({
  key: 'my-asset-requests',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'My Asset Requests',
  route: '/asset-management/my-asset-requests',
  summary:
    'Self-service portal to draft, submit, track, and manage personal or project-based asset requests and monitor stock assignment progress.',
  audience: 'Employees requesting tools, IT hardware, or project equipment.',
  actions: [
    {
      anchor: 'my-asset-requests.list',
      label: 'My asset requests table',
      does: 'Lists your personal and project asset requests with approval state and assignment progress.',
    },
    {
      anchor: 'my-asset-requests.list.create',
      label: 'New Request',
      does: 'Creates a draft asset request for an asset sub-category, quantity, required date, and duration.',
      permission: 'create',
    },
    {
      anchor: 'my-asset-requests.filters',
      label: 'Filter bar',
      does: 'Filters your requests by company, status, request type, duration type, category, sub-category, and project.',
    },
    {
      anchor: 'my-asset-requests.create.submit',
      label: 'Create Draft',
      does: 'Saves the new asset request draft before formal signatory submission.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'My Asset Requests',
      caption: 'Employee self-service queue for requesting company assets.',
    },
  ],
  related: ['my-asset-requests/detail', 'my-asset-return-requests', 'all-asset-requests'],
})
