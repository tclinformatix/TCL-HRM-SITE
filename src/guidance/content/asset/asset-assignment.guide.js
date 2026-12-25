import { defineGuide } from '../../schema.js'

/**
 * Asset Assignments — src/app/(admin)/asset-management/asset-assignment/
 */
export default defineGuide({
  key: 'asset-assignment',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Assignments',
  route: '/asset-management/asset-assignment',
  summary:
    'Assign active or idle assets to operators, sites, and projects, track assignment durations and condition notes, and release assets back to idle inventory.',
  audience: 'Asset controllers, fleet coordinators, and project site managers.',
  sections: [
    {
      title: 'Assigning and removing assignments',
      body: 'Creating an assignment transitions the chosen asset to **Assigned** status. Using the **Remove** action on an active assignment marks the assignment as **Removed** (setting Assigned To to today) and returns the asset to **Idle** status so it can be reallocated.',
    },
  ],
  actions: [
    {
      anchor: 'asset-assignment.list',
      label: 'Assignments table',
      does: 'Lists asset assignments with asset code, assignment dates, operator, status badge, and Remove action for active rows.',
    },
    {
      anchor: 'asset-assignment.list.create',
      label: 'Create Assignment',
      does: 'Opens the form to assign an available active/idle asset to an operator, location, and project.',
      permission: 'create',
    },
    {
      anchor: 'asset-assignment.filters',
      label: 'Filter bar',
      does: 'Narrows assignments by company, status, asset, operator, location, project, and assignment date range.',
    },
    {
      anchor: 'asset-assignment.filters.erp_asset_assignment_status',
      label: 'Status filter',
      does: 'Filters assignments by status (Assigned, Waiting for Stock, Removed, Returned).',
    },
    {
      anchor: 'asset-assignment.create.submit',
      label: 'Create Assignment',
      does: 'Saves the assignment and updates the asset status to Assigned.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Asset Assignments',
      caption: 'Operational tracking of who holds each assigned asset and where.',
    },
  ],
  related: ['asset-assignment/detail', 'asset'],
})
