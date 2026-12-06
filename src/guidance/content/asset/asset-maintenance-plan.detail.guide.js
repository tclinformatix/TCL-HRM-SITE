import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset-maintenance-plan/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Maintenance Plan Details',
  route: '/asset-management/asset-maintenance-plan/{plan}',
  entry: {
    row: 'asset-maintenance-plan.list',
    route: '/asset-management/asset-maintenance-plan',
  },
  summary:
    'Review preventive service intervals, last service date/hours, computed next due date/hours, and toggle plan activation.',
  audience: 'Maintenance planners and workshop managers.',
  actions: [
    {
      anchor: 'asset-maintenance-plan/detail.header',
      label: 'Plan header & actions',
      does: 'Provides Edit, Delete, and Audit History controls.',
    },
    {
      anchor: 'asset-maintenance-plan/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the plan interval, last service metrics, or active status.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Maintenance Plan Details',
      caption: 'Preventive service interval schedule and computed next due metrics.',
    },
  ],
  related: ['asset-maintenance-plan', 'asset'],
})
