import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-configuration',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Production Configuration',
  route: '/production-management/production-configuration',
  summary:
    'Configure WIP, absorbed labour/machine/overhead accounts, variance accounts, actual spend expense mappings for overhead true-up, default plant store, and co-product costing rules.',
  audience: 'Manufacturing controllers, plant accountants, and ERP implementers.',
  actions: [
    {
      anchor: 'production-configuration.filters',
      label: 'Select company',
      does: 'Loads active WIP, absorption, variance, journal, and spend accounts for the selected company.',
    },
    {
      anchor: 'production-configuration.filters.company',
      label: 'Company switcher',
      does: 'Switches between authorized companies to review or save plant accounting defaults.',
    },
  ],
  screens: [
    {
      id: 'setup',
      title: 'Plant WIP, Absorption & Variance Setup',
      caption: 'Account mapping and over-production tolerance per company.',
    },
  ],
  related: ['work-centers', 'bom', 'production-overhead', 'production-costing'],
})
