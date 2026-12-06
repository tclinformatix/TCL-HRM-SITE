import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'work-type/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Work Type Details',
  route: '/project-management/work-type/{id}',
  entry: {
    row: 'work-type.list',
    route: '/project-management/work-type',
  },
  summary:
    'Inspect a work type and its parent project, edit or delete the discipline, and manage associated Work Breakdown nodes directly underneath it.',
  audience: 'Project planners, quantity surveyors, and project engineers.',
  actions: [
    {
      anchor: 'work-type/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History controls for the selected work type.',
    },
    {
      anchor: 'work-type/detail.edit.submit',
      label: 'Update Work Type',
      does: 'Saves updates to the work type name.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Work Type Details',
      caption: 'Work type metadata and associated Work Breakdown records.',
    },
  ],
  related: ['work-type', 'work-breakdown', 'work-breakdown/detail'],
})
