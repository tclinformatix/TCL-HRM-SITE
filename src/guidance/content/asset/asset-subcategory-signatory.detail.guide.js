import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset-subcategory-signatory/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Sub Category Signatory Details',
  route: '/asset-management/asset-subcategory-signatory/{layer}',
  entry: {
    row: 'asset-subcategory-signatory.list',
    route: '/asset-management/asset-subcategory-signatory',
  },
  summary:
    'Review approval level details and assigned signatory employees, or edit the layer’s signatory roster.',
  audience: 'Asset administrators and operations heads.',
  actions: [
    {
      anchor: 'asset-subcategory-signatory/detail.header',
      label: 'Layer header & actions',
      does: 'Shows approval level number, name, and Edit / Delete / History controls.',
    },
    {
      anchor: 'asset-subcategory-signatory/detail.signatories',
      label: 'Assigned Signatories table',
      does: 'Lists every employee authorized to approve requests at this level.',
    },
    {
      anchor: 'asset-subcategory-signatory/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the approval layer name or signatory roster.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Asset Sub Category Signatory Details',
      caption: 'Approval layer metadata and searchable signatory employee table.',
    },
  ],
  related: ['asset-subcategory-signatory', 'asset-sub-category'],
})
