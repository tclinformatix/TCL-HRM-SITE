import { defineGuide } from '../../schema.js'

/**
 * Asset Sub Category Signatories — src/app/(admin)/asset-management/asset-subcategory-signatory/
 */
export default defineGuide({
  key: 'asset-subcategory-signatory',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Sub Category Signatories',
  route: '/asset-management/asset-subcategory-signatory',
  summary:
    'Configure multi-level approval chains per asset sub-category so asset requests and return requests route through the right approvers.',
  audience: 'Asset administrators and operations heads.',
  sections: [
    {
      title: 'Selecting a sub-category before editing layers',
      body: 'Choose a **Company**, **Category**, and **Sub Category** in the filter bar first. Approval layers load in sequential order (`Level 1`, `Level 2`, …) and you can assign one or more employees to each layer.',
    },
  ],
  actions: [
    {
      anchor: 'asset-subcategory-signatory.list',
      label: 'Approval layers table',
      does: 'Lists sequential approval layers for the selected asset sub-category.',
    },
    {
      anchor: 'asset-subcategory-signatory.list.create',
      label: 'Create Approval Layer',
      does: 'Adds a new approval level with selected employee signatories for the active sub-category.',
      permission: 'create',
    },
    {
      anchor: 'asset-subcategory-signatory.filters',
      label: 'Filter bar',
      does: 'Selects Company, Category, and Sub Category to scope the approval chain.',
    },
    {
      anchor: 'asset-subcategory-signatory.filters.erp_asset_sig_category',
      label: 'Category filter',
      does: 'Selects the parent asset category.',
    },
    {
      anchor: 'asset-subcategory-signatory.filters.erp_asset_sig_sub_category',
      label: 'Sub Category filter',
      does: 'Selects the target sub-category whose approval layers will load.',
    },
    {
      anchor: 'asset-subcategory-signatory.create.submit',
      label: 'Create Layer',
      does: 'Saves the approval level and its assigned signatories.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Asset Sub Category Signatories',
      caption: 'Approval level configuration scoped by category and sub-category.',
    },
  ],
  related: ['asset-subcategory-signatory/detail', 'asset-sub-category'],
})
