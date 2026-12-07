import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-overhead',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Overhead True-up',
  route: '/production-management/overhead-true-up',
  summary:
    'Reconcile actual plant GL expenses per cost center (labour, machine, overhead) against absorbed conversion at period close and preview before creating a true-up run.',
  audience: 'Plant accountants and financial controllers.',
  actions: [
    {
      anchor: 'production-overhead.filters',
      label: 'Filter true-up runs',
      does: 'Search by run number or fiscal period, or filter by approval/posting status.',
    },
    {
      anchor: 'production-overhead.filters.erp_prod_true_up_status',
      label: 'Status filter',
      does: 'Filters Draft, Pending approval, Rejected, Posted, or Cancelled true-up runs.',
    },
    {
      anchor: 'production-overhead.list',
      label: 'True-up runs register',
      does: 'Lists run number, fiscal period, actual spend, absorbed conversion, under/over gap, and status.',
    },
    {
      anchor: 'production-overhead.list.create',
      label: 'New True-up',
      does: 'Previews period plant spend vs absorbed totals by cost center before creating a Draft run.',
      permission: 'create',
    },
    {
      anchor: 'production-overhead.create.submit',
      label: 'Create Draft',
      does: 'Saves the computed month-end true-up run as a Draft.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Overhead True-up Runs',
      caption: 'One run per fiscal period settling under- or over-absorbed plant conversion.',
    },
  ],
  related: ['production-overhead/detail', 'production-configuration', 'production-costing'],
})
