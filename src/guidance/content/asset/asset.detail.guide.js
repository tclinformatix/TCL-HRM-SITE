import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Details',
  route: '/asset-management/asset/{asset}',
  entry: {
    row: 'asset.list',
    route: '/asset-management/asset',
  },
  summary:
    'Complete asset command center: inspect technical specifications, financial/insurance info, depreciation policy, change lifecycle status, audit custodian/status/assignment history, and log work, meter, fuel, and maintenance records.',
  audience: 'Asset controllers, plant engineers, and finance teams.',
  actions: [
    {
      anchor: 'asset/detail.header',
      label: 'Asset header, status transition & history',
      does: 'Displays asset code and status, inline Change Status workflow, History menu (Audit, Custodian, Status, Assignment), Edit, and Delete.',
    },
    {
      anchor: 'asset/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates editable asset attributes while validating category/sub-category required fields.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Asset Details',
      caption: 'Asset specifications, depreciation defaults, history modals, and tabbed operational logs.',
    },
  ],
  related: ['asset', 'asset-work-log', 'asset-meter-reading', 'asset-fuel-log', 'asset-maintenance-plan'],
})
