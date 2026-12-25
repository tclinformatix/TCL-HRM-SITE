import { defineGuide } from '../../schema.js'

/**
 * Budget Management — src/app/(admin)/project-management/budget-management/
 */
export default defineGuide({
  key: 'budget-management',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Budget Management',
  route: '/project-management/budget-management',
  summary:
    'Create and track BOQ-linked budgeting headers with VAT configuration, approval lifecycle status, report exports, and versioned budget details.',
  audience: 'Project managers, quantity surveyors, finance controllers, and approvers.',
  actions: [
    {
      anchor: 'budget-management.list',
      label: 'Budgeting Headers table',
      does: 'Displays budgeting headers with title, project code, BOQ header code, VAT %, and approval status. Click any row to manage versions and budget items.',
    },
    {
      anchor: 'budget-management.filters',
      label: 'Filter bar',
      does: 'Filters budgeting headers by company, project, and approval status.',
    },
    {
      anchor: 'budget-management.list.create',
      label: 'Create Budgeting Header',
      does: 'Links a project, BOQ header, and BOQ item with a budget title and VAT %, then opens its budgeting workspace.',
      permission: 'create',
    },
    {
      anchor: 'budget-management.create.submit',
      label: 'Save Budgeting Header',
      does: 'Creates the budgeting header and redirects to its detail screen to enter budget items.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Budgeting Headers',
      caption: 'Register of BOQ budgeting headers with project and status filters and report exports.',
    },
  ],
  related: ['budget-management/detail', 'budget-items', 'boq-management', 'boq-items'],
})
