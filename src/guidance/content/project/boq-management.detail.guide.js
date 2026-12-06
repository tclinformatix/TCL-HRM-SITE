import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'boq-management/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'BOQ Header Details & Items',
  route: '/project-management/boq-management/boq-items/{boqHeaderId}',
  entry: {
    row: 'boq-management.list',
    route: '/project-management/boq-management',
  },
  summary:
    'Review BOQ header metadata, download the BOQ Receipt PDF, manage WBS-linked BOQ line items, bulk import items, export item statements, and create or open linked budgets.',
  audience: 'Quantity surveyors, project engineers, and estimation teams.',
  actions: [
    {
      anchor: 'boq-management/detail.header',
      label: 'BOQ Header toolbar',
      does: 'Provides Edit, Delete, Record Audit History, and BOQ Receipt PDF preview/download.',
    },
    {
      anchor: 'boq-management/detail.edit.submit',
      label: 'Update BOQ Header',
      does: 'Saves title and status updates for the BOQ header.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'BOQ Header Details',
      caption: 'BOQ metadata card paired with the scoped BOQ Items table, WBS tree picker, bulk upload, and budget drill-down.',
    },
  ],
  related: ['boq-management', 'boq-items', 'work-breakdown', 'budget-management'],
})
