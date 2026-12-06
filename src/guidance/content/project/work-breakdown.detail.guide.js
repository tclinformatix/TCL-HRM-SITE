import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'work-breakdown/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Work Breakdown Details',
  route: '/project-management/work-breakdown/{id}',
  entry: {
    row: 'work-breakdown.list',
    route: '/project-management/work-breakdown',
  },
  summary:
    'Inspect a WBS node code, work type, and parent metadata, rename the node safely without detaching it from its parent, and navigate the interactive WBS hierarchy tree.',
  audience: 'Project planners, quantity surveyors, and project engineers.',
  actions: [
    {
      anchor: 'work-breakdown/detail.header',
      label: 'Header actions',
      does: 'Provides Edit, Delete, and Audit History controls for this WBS node.',
    },
    {
      anchor: 'work-breakdown/detail.edit.submit',
      label: 'Update Work Breakdown',
      does: 'Renames the node while preserving its existing work type and parent relationship.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Work Breakdown Details',
      caption: 'Node specifications and interactive ancestor/descendant WBS hierarchy tree.',
    },
  ],
  related: ['work-breakdown', 'work-type', 'work-type/detail'],
})
