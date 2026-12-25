import { defineGuide } from '../../schema.js'

/**
 * Project Types — src/app/(admin)/project-management/project-types/
 */
export default defineGuide({
  key: 'project-types',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Project Types',
  route: '/project-management/project-types',
  summary:
    'Categorize company projects (such as Infrastructure, Residential, or Commercial) so reporting, dashboards, and project creation stay consistent.',
  audience: 'Project administrators and operations managers.',
  actions: [
    {
      anchor: 'project-types.list',
      label: 'Project types table',
      does: 'Lists every project type for the selected company along with the number of assigned projects.',
    },
    {
      anchor: 'project-types.filters',
      label: 'Company selector',
      does: 'Switches the active company scope for viewing, exporting, and bulk-uploading project types.',
    },
    {
      anchor: 'project-types.list.create',
      label: 'Create Project Type',
      does: 'Opens the modal to add a new project type under the selected company.',
      permission: 'create',
    },
    {
      anchor: 'project-types.create.submit',
      label: 'Save Project Type',
      does: 'Validates and creates the project type record.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Project Types Directory',
      caption: 'Manage project classifications, bulk uploads, exports, and audit history.',
    },
  ],
  related: ['project-types/detail', 'project', 'project-reports'],
})
