import { defineGuide } from '../../schema.js'

/**
 * Work Breakdowns — src/app/(admin)/project-management/work-breakdown/
 */
export default defineGuide({
  key: 'work-breakdown',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Work Breakdowns',
  route: '/project-management/work-breakdown',
  summary:
    'Build and explore the multi-level Work Breakdown Structure (WBS) tree under each project and work type, with lazy parent-child expansion and child creation.',
  audience: 'Project planners, quantity surveyors, and project engineers.',
  actions: [
    {
      anchor: 'work-breakdown.list',
      label: 'Work breakdown tree table',
      does: 'Displays root WBS nodes and lazily expands child breakdowns inline; lets you create child nodes, edit names, view hierarchy details, or delete leaf nodes.',
    },
    {
      anchor: 'work-breakdown.filters',
      label: 'Filter bar',
      does: 'Filters the tree by company, project, work type, and parent breakdown.',
    },
    {
      anchor: 'work-breakdown.list.create',
      label: 'Create Breakdown',
      does: 'Opens the modal to add a root or child WBS node under a work type.',
      permission: 'create',
    },
    {
      anchor: 'work-breakdown.create.submit',
      label: 'Save Work Breakdown',
      does: 'Validates and creates the work breakdown node.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Work Breakdown Tree',
      caption: 'Interactive hierarchical WBS view with analytics, bulk upload, and exports.',
    },
  ],
  related: ['work-breakdown/detail', 'work-type', 'project'],
})
