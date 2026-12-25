import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'routings/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Routing Details',
  route: '/production-management/routings/{id}',
  entry: {
    row: 'routings.list',
    route: '/production-management/routings',
  },
  summary:
    'Review setup and run hours per operation, inspect BOMs referencing the routing, or copy a locked routing into a new editable draft.',
  audience: 'Process engineers and production planners.',
  actions: [
    {
      anchor: 'routings/detail.header',
      label: 'Copy, Edit & Delete',
      does: 'Copy locked routings into an editable clone, edit details, or delete unused routings.',
    },
    {
      anchor: 'routings/detail.overview',
      label: 'Routing Summary',
      does: 'Displays total setup hours, total run hours per unit, item restriction, and lock status.',
    },
    {
      anchor: 'routings/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the routing header or unlocked operations.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Routing Workspace',
      caption: 'Operations sequence table and BOM usage references.',
    },
  ],
  related: ['routings', 'bom', 'work-centers'],
})
