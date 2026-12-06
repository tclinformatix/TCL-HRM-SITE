import { defineGuide } from '../../schema.js'

/**
 * Work Types — src/app/(admin)/project-management/work-type/
 */
export default defineGuide({
  key: 'work-type',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Work Types',
  route: '/project-management/work-type',
  summary:
    'Define project-scoped work type disciplines (for example Civil, Mechanical, or Electrical) that group hierarchical Work Breakdown Structure (WBS) items.',
  audience: 'Project engineers, planners, and project administrators.',
  actions: [
    {
      anchor: 'work-type.list',
      label: 'Work types table',
      does: 'Lists work types with their parent project, breakdown count, and row actions.',
    },
    {
      anchor: 'work-type.filters',
      label: 'Filter bar',
      does: 'Filters work types by company and project, and refreshes the optional analytics strip.',
    },
    {
      anchor: 'work-type.list.create',
      label: 'Create Work Type',
      does: 'Opens the modal to create a new work type linked to a company and project.',
      permission: 'create',
    },
    {
      anchor: 'work-type.create.submit',
      label: 'Save Work Type',
      does: 'Validates and creates the work type record.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Work Types',
      caption: 'Project work disciplines with collapsible statistics, bulk upload, and exports.',
    },
  ],
  related: ['work-type/detail', 'work-breakdown', 'project'],
})
