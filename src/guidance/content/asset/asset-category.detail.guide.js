import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset-category/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Category Details',
  route: '/asset-management/asset-category/{category}',
  entry: {
    row: 'asset-category.list',
    route: '/asset-management/asset-category',
  },
  summary:
    'Inspect and edit category depreciation defaults, configure category-level asset field requirements, and manage child sub-categories and assets.',
  audience: 'Asset managers and ERP administrators.',
  actions: [
    {
      anchor: 'asset-category/detail.header',
      label: 'Category header & actions',
      does: 'Shows category name, code prefix, Edit, History, and Delete actions.',
    },
    {
      anchor: 'asset-category/detail.field_requirements',
      label: 'Asset Field Requirements',
      does: 'Marks technical asset fields as Required, Optional, or Hidden for all sub-categories and assets in this category.',
    },
    {
      anchor: 'asset-category/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the category specifications and default depreciation policy.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Asset Category Details',
      caption: 'Category depreciation defaults, field requirements editor, and related tabs.',
    },
  ],
  related: ['asset-category', 'asset-sub-category', 'asset'],
})
