import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'asset-sub-category/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Sub Category Details',
  route: '/asset-management/asset-sub-category/{subCategory}',
  entry: {
    row: 'asset-sub-category.list',
    route: '/asset-management/asset-sub-category',
  },
  summary:
    'Review sub-category details, compare inherited category field rules against sub-category overrides, and browse or register assets under this sub-category.',
  audience: 'Asset managers and ERP administrators.',
  actions: [
    {
      anchor: 'asset-sub-category/detail.header',
      label: 'Sub-category header & actions',
      does: 'Displays sub-category identity with Edit, History, and Delete actions.',
    },
    {
      anchor: 'asset-sub-category/detail.field_requirements',
      label: 'Inherited & Specific Field Requirements',
      does: 'Shows read-only inherited category rules alongside editable sub-category-specific field rules.',
    },
    {
      anchor: 'asset-sub-category/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the sub-category name and description.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Asset Sub Category Details',
      caption: 'Sub-category profile, inherited/specific field rules, and asset sub-table.',
    },
  ],
  related: ['asset-sub-category', 'asset-category', 'asset'],
})
