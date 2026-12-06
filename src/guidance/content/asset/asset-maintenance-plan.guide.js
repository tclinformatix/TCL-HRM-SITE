import { defineGuide } from '../../schema.js'

/**
 * Asset Maintenance Plans — src/app/(admin)/asset-management/asset-maintenance-plan/
 */
export default defineGuide({
  key: 'asset-maintenance-plan',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Maintenance Plans',
  route: '/asset-management/asset-maintenance-plan',
  summary:
    'Schedule preventive maintenance intervals by calendar days or machine operating hours and monitor next due dates, due hours, and active plan coverage.',
  audience: 'Maintenance planners, workshop managers, and plant engineers.',
  sections: [
    {
      title: 'Day-based vs hour-based intervals',
      body: 'Each preventive maintenance plan uses **either** `Interval (Days)` **or** `Interval (Hours)` — not both. Enter last service date or hour meter reading so the system computes the next due date or hour threshold automatically.',
    },
  ],
  actions: [
    {
      anchor: 'asset-maintenance-plan.list',
      label: 'Maintenance plans table',
      does: 'Lists preventive maintenance plans with intervals, last service data, computed next due date/hours, and Active status.',
    },
    {
      anchor: 'asset-maintenance-plan.list.create',
      label: 'Create Maintenance Plan',
      does: 'Creates a new day-based or hour-based preventive service plan for an asset.',
      permission: 'create',
    },
    {
      anchor: 'asset-maintenance-plan.filters',
      label: 'Filter bar',
      does: 'Filters plans by company, asset, active state, and due status.',
    },
    {
      anchor: 'asset-maintenance-plan.create.submit',
      label: 'Create Plan',
      does: 'Validates interval XOR rules and saves the maintenance plan.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Asset Maintenance Plans',
      caption: 'Preventive maintenance schedules with active/inactive analytics.',
    },
  ],
  related: ['asset-maintenance-plan/detail', 'asset'],
})
