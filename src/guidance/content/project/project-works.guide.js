import { defineGuide } from '../../schema.js'

/**
 * Project Works — src/app/(admin)/project-management/project-works/
 */
export default defineGuide({
  key: 'project-works',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Project Works',
  route: '/project-management/project-works',
  summary:
    'Manage executable work packages across projects, track delivery dates and workflow statuses, and open, auto-create, or download the linked BOQ directly from any row.',
  audience: 'Project managers, site engineers, and quantity surveyors.',
  actions: [
    {
      anchor: 'project-works.list',
      label: 'Project works table',
      does: 'Lists work packages with Work ID, Project, Parent Work, Expected Delivery, Status, and direct BOQ actions (BOQ Items, Create BOQ, Download BOQ PDF).',
    },
    {
      anchor: 'project-works.filters',
      label: 'Filter bar',
      does: 'Filters work packages by company, project, parent work, and status.',
    },
    {
      anchor: 'project-works.list.create',
      label: 'Add Work',
      does: 'Opens the modal to create a new work package with optional parent work and expected delivery date.',
      permission: 'create',
    },
    {
      anchor: 'project-works.create.submit',
      label: 'Save Work',
      does: 'Validates and creates the work package.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Project Works',
      caption: 'Cross-project work package registry with BOQ integration, bulk upload, and exports.',
    },
  ],
  related: ['project', 'project/detail', 'boq-management', 'boq-items'],
})
