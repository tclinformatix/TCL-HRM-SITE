import { defineGuide } from '../../schema.js'

/**
 * BOQ Management — src/app/(admin)/project-management/boq-management/
 */
export default defineGuide({
  key: 'boq-management',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'BOQ Management',
  route: '/project-management/boq-management',
  summary:
    'Manage Bill of Quantities (BOQ) headers linked to project work packages, filter by project and status, bulk upload BOQ headers, and drill into line items.',
  audience: 'Quantity surveyors, project engineers, and project managers.',
  actions: [
    {
      anchor: 'boq-management.list',
      label: 'BOQ Headers table',
      does: 'Lists BOQ headers with auto-generated code, title, status, project, and project work. Click any row to manage its BOQ items.',
    },
    {
      anchor: 'boq-management.filters',
      label: 'Filter bar',
      does: 'Filters BOQ headers by company, project, and status (Draft, Pending, Approved).',
    },
    {
      anchor: 'boq-management.list.create',
      label: 'Create BOQ Header',
      does: 'Opens the BOQ Header modal to link a project and project work, auto-filling the title from the selected work.',
      permission: 'create',
    },
    {
      anchor: 'boq-management.create.submit',
      label: 'Save BOQ Header',
      does: 'Validates and creates the BOQ header with an auto-generated BOQ code.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'BOQ Headers Register',
      caption: 'Central list of BOQ headers with project/status filters, bulk upload, and report exports.',
    },
  ],
  related: ['boq-management/detail', 'boq-items', 'project-works', 'budget-management'],
})
