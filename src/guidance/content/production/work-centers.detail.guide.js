import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'work-centers/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Work Center Details',
  route: '/production-management/work-centers/{id}',
  entry: {
    row: 'work-centers.list',
    route: '/production-management/work-centers',
  },
  summary:
    'Inspect capacity, weekly operating hours, current rate in force, historical effective-dated rates, and routings using this work center.',
  audience: 'Production engineers and plant controllers.',
  actions: [
    {
      anchor: 'work-centers/detail.header',
      label: 'Edit, Delete & Audit History',
      does: 'Edit work-center metadata, delete unused records, or inspect the change audit trail.',
    },
    {
      anchor: 'work-centers/detail.overview',
      label: 'Capacity & Rate Summary',
      does: 'Shows parent plant, cost center, store, weekly working hours, and the rate in force today.',
    },
    {
      anchor: 'work-centers/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the work center parameters.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Work Center Workspace',
      caption: 'Tabbed view of effective-dated rates and linked routings.',
    },
  ],
  related: ['work-centers', 'routings', 'routings/detail'],
})
