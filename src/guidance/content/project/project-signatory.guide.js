import { defineGuide } from '../../schema.js'

/**
 * Project Signatory — src/app/(admin)/project-management/project-signatory/
 */
export default defineGuide({
  key: 'project-signatory',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Project Signatory',
  route: '/project-management/project-signatory',
  summary:
    'Configure ordered approval layers and assign authorized employee signatories per project so project approvals follow a governed multi-tier chain.',
  audience: 'Project administrators, operations directors, and approval governance managers.',
  actions: [
    {
      anchor: 'project-signatory.list',
      label: 'Signatory layers table',
      does: 'Displays ordered approval layers (Layer 1, Layer 2, …) and assigned signatories for the selected project.',
    },
    {
      anchor: 'project-signatory.filters',
      label: 'Company & Project filters',
      does: 'Selects the company and required project whose signatory layers you want to inspect or update.',
    },
    {
      anchor: 'project-signatory.list.create',
      label: 'Create Layer',
      does: 'Opens the modal to add the next sequential approval layer and assign one or more employee signatories.',
      permission: 'create',
    },
    {
      anchor: 'project-signatory.create.submit',
      label: 'Save Layer',
      does: 'Validates and creates the signatory layer for the selected project.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Project Signatory Layers',
      caption: 'Ordered project approval chain configuration and employee signatory assignments.',
    },
  ],
  related: ['project', 'project/detail', 'erp-signatory-engine'],
})
