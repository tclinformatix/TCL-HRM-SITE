import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'project/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Project Details',
  route: '/project-management/project/{projectId}',
  entry: {
    row: 'project.list',
    route: '/project-management/project',
  },
  summary:
    'View full project specifications, manage project-scoped work packages and BOQs, import master Works + BOQ + Budget workbooks, jump to Project Signatories, and track work completion statistics.',
  audience: 'Project directors, project managers, site engineers, and quantity surveyors.',
  actions: [
    {
      anchor: 'project/detail.header',
      label: 'Project header & master actions',
      does: 'Provides Edit, Delete, Audit History, Project Signatory shortcut, and Master Bulk Upload (Works + BOQ + Budget) controls.',
    },
    {
      anchor: 'project/detail.edit.submit',
      label: 'Update Project',
      does: 'Saves edits to project details including location, manager, client, and contract value.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Project Details',
      caption: 'Project specifications, project-scoped Works table with BOQ actions, and interactive status statistics.',
    },
  ],
  related: ['project', 'project-works', 'project-signatory', 'project-types'],
})
