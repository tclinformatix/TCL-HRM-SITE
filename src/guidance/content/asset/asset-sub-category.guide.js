import { defineGuide } from '../../schema.js'

/**
 * Asset Sub Categories — src/app/(admin)/asset-management/asset-sub-category/
 */
export default defineGuide({
  key: 'asset-sub-category',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Sub Categories',
  route: '/asset-management/asset-sub-category',
  summary:
    'Subdivide asset categories into specialized equipment classes with auto-generated code prefixes and fine-grained field requirement overrides.',
  audience: 'Asset managers and ERP administrators.',
  sections: [
    {
      title: 'Inherited vs sub-category field rules',
      body: 'Every sub-category automatically inherits its parent category’s field requirements. Open any sub-category row to add sub-category-specific overrides or create assets directly under that sub-category.',
    },
  ],
  actions: [
    {
      anchor: 'asset-sub-category.list',
      label: 'Sub-categories table',
      does: 'Lists asset sub-categories with parent category, code prefix, and description.',
    },
    {
      anchor: 'asset-sub-category.list.create',
      label: 'Create Sub Category',
      does: 'Opens the form to create a new sub-category under an existing asset category.',
      permission: 'create',
    },
    {
      anchor: 'asset-sub-category.list.search',
      label: 'Search',
      does: 'Searches sub-categories by name, category, code prefix, or description.',
    },
    {
      anchor: 'asset-sub-category.filters',
      label: 'Filter bar',
      does: 'Narrows sub-categories by company and parent asset category.',
    },
    {
      anchor: 'asset-sub-category.filters.company',
      label: 'Company filter',
      does: 'Switches the active company scope.',
    },
    {
      anchor: 'asset-sub-category.filters.erp_asset_category',
      label: 'Category filter',
      does: 'Filters sub-categories belonging to a specific parent category.',
    },
    {
      anchor: 'asset-sub-category.create.submit',
      label: 'Save Sub Category',
      does: 'Saves the sub-category and generates its code prefix.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Asset Sub Categories',
      caption: 'Sub-category directory filterable by parent category.',
    },
  ],
  related: ['asset-sub-category/detail', 'asset-category', 'asset-subcategory-signatory'],
})
