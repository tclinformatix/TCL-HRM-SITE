import { defineGuide } from '../../schema.js'

/**
 * My Asset Return Requests — src/app/(admin)/asset-management/my-asset-return-requests/
 */
export default defineGuide({
  key: 'my-asset-return-requests',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'My Asset Return Requests',
  route: '/asset-management/my-asset-return-requests',
  summary:
    'Self-service portal to submit return requests for assets assigned to you and monitor handover approval status.',
  audience: 'Employees and equipment operators returning assigned company assets.',
  actions: [
    {
      anchor: 'my-asset-return-requests.list',
      label: 'My return requests table',
      does: 'Lists your return requests with assigned asset details, condition, reason, and approval status.',
    },
    {
      anchor: 'my-asset-return-requests.list.create',
      label: 'Request Return',
      does: 'Creates a new asset return request by selecting an assigned asset and stating condition and reason.',
      permission: 'create',
    },
    {
      anchor: 'my-asset-return-requests.filters',
      label: 'Filter bar',
      does: 'Filters your return requests by company, return status, category, sub-category, and assignment.',
    },
    {
      anchor: 'my-asset-return-requests.create.submit',
      label: 'Submit Return Request',
      does: 'Submits your asset return request for signatory review.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'My Asset Return Requests',
      caption: 'Employee self-service queue for returning assigned assets.',
    },
  ],
  related: ['my-asset-return-requests/detail', 'my-asset-requests', 'all-asset-return-requests'],
})
