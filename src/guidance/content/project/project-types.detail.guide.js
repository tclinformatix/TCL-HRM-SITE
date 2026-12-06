import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'project-types/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Project Type Details',
  route: '/project-management/project-types/{id}',
  entry: {
    row: 'project-types.list',
    route: '/project-management/project-types',
  },
  summary:
    'Inspect project type specifications, rename or delete the project type, and browse or create projects assigned to this classification.',
  audience: 'Project administrators and operations managers.',
  actions: [
    {
      anchor: 'project-types/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History controls for the current project type.',
    },
    {
      anchor: 'project-types/detail.edit.submit',
      label: 'Update Project Type',
      does: 'Saves changes to the project type name.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Project Type Details',
      caption: 'Type specifications and paginated table of assigned projects.',
    },
  ],
  related: ['project-types', 'project', 'project/detail'],
})
