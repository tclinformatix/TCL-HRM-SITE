import { defineGuide } from '../../schema.js'

/**
 * Projects — src/app/(admin)/project-management/project/
 */
export default defineGuide({
  key: 'project',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Projects',
  route: '/project-management/project',
  summary:
    'Central register of all company projects with location, manager, client, contract value, work counts, bulk import, and direct drill-down to works, BOQ, and signatories.',
  audience: 'Project directors, project managers, and ERP administrators.',
  actions: [
    {
      anchor: 'project.list',
      label: 'Projects table',
      does: 'Lists projects with code, name, short name, type, location, manager, contract value, and clickable work counts.',
    },
    {
      anchor: 'project.filters',
      label: 'Filter bar',
      does: 'Filters projects by company, location, project type, and location-scoped manager.',
    },
    {
      anchor: 'project.list.create',
      label: 'Create Project',
      does: 'Opens the project creation modal with inline Project Type quick-create and optional client picker.',
      permission: 'create',
    },
    {
      anchor: 'project.create.submit',
      label: 'Save Project',
      does: 'Validates and creates the project record.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Projects Register',
      caption: 'Master directory of active projects with filters, bulk upload, and exports.',
    },
  ],
  related: ['project/detail', 'project-types', 'project-works', 'project-signatory'],
})
