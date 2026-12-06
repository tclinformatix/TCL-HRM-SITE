import { defineGuide } from '../../schema.js'

/**
 * Asset Categories — src/app/(admin)/asset-management/asset-category/
 */
export default defineGuide({
  key: 'asset-category',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Asset Categories',
  route: '/asset-management/asset-category',
  summary:
    'Define top-level asset classes with default depreciation policies and company-wide field requirement rules inherited by sub-categories and assets.',
  audience: 'Asset managers, fixed-asset accountants, and ERP administrators.',
  sections: [
    {
      title: 'Depreciation defaults and field requirements',
      body: 'Each category sets default **depreciation method**, **useful life**, **residual percent**, **convention**, and (for Reducing Balance / Fixed Percentage) **annual rate**. Open any category row to configure which technical fields are Required, Optional, or Hidden for all assets in that category.',
    },
  ],
  actions: [
    {
      anchor: 'asset-category.list',
      label: 'Categories table',
      does: 'Lists asset categories for the selected company with code prefix, depreciation policy, and residual settings. Click any row to manage field requirements and sub-categories.',
    },
    {
      anchor: 'asset-category.list.create',
      label: 'Create Category',
      does: 'Opens the form to create a new asset category and its default depreciation policy.',
      permission: 'create',
    },
    {
      anchor: 'asset-category.list.search',
      label: 'Search',
      does: 'Searches categories by name, code prefix, description, or depreciation settings.',
    },
    {
      anchor: 'asset-category.filters.company',
      label: 'Company filter',
      does: 'Switches the active company scope.',
    },
    {
      anchor: 'asset-category.create.submit',
      label: 'Create Category',
      does: 'Saves the new asset category and opens its details page.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-asset-category',
      title: 'Create a new asset category',
      steps: [
        {
          anchor: 'asset-category.list.create',
          title: 'Open Create Category',
          text: 'Click **Create Category** to launch the category form.',
          next: 'click',
        },
        {
          anchor: 'asset-category.create.submit',
          title: 'Save category',
          text: 'Enter the category name, set depreciation defaults, and click **Create Category**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Asset Categories',
      caption: 'Company asset categories with default depreciation methods and code prefixes.',
    },
  ],
  related: ['asset-category/detail', 'asset-sub-category', 'asset'],
})
