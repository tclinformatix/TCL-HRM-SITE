import { defineGuide } from '../../schema.js'

/**
 * Assets — src/app/(admin)/asset-management/asset/
 */
export default defineGuide({
  key: 'asset',
  version: 1,
  updated: '2026-12-06',
  module: 'Asset Management',
  title: 'Assets',
  route: '/asset-management/asset',
  summary:
    'Central register of all physical, IT, vehicle, plant, and land assets with dynamic category-driven attributes, custodian tracking, and operational log hubs.',
  audience: 'Asset controllers, plant managers, site engineers, and finance teams.',
  sections: [
    {
      title: 'Dynamic asset fields and lifecycle rules',
      body: 'When creating an asset, choosing a **Category** and **Sub Category** dynamically reveals Required and Optional specification fields (serial number, chassis, IP address, land area, and operational log toggles). Only assets in **Idle** or **Disposed** status can be deleted.',
    },
  ],
  actions: [
    {
      anchor: 'asset.list',
      label: 'Assets register',
      does: 'Lists company assets with auto-generated asset code, category/sub-category, custodian, location, purchase cost, and status.',
    },
    {
      anchor: 'asset.list.create',
      label: 'Create Asset',
      does: 'Opens the dynamic asset registration form tailored to the chosen category and sub-category.',
      permission: 'create',
    },
    {
      anchor: 'asset.list.search',
      label: 'Search',
      does: 'Searches assets by code, name, category, sub-category, custodian, location, project, or status.',
    },
    {
      anchor: 'asset.filters',
      label: 'Filter bar',
      does: 'Filters assets by company, status, category, sub-category, location, project, custodian, and purchase date range.',
    },
    {
      anchor: 'asset.filters.erp_asset_status',
      label: 'Status filter',
      does: 'Filters assets by lifecycle status (Draft, Active, Assigned, Idle, Breakdown, Under Maintenance, Disposed, Sold, Lost).',
    },
    {
      anchor: 'asset.filters.erp_asset_list_category',
      label: 'Category filter',
      does: 'Filters assets belonging to a selected category and unlocks the sub-category filter.',
    },
    {
      anchor: 'asset.filters.erp_asset_list_sub_category',
      label: 'Sub Category filter',
      does: 'Narrows assets to a specific sub-category within the selected category.',
    },
    {
      anchor: 'asset.create.submit',
      label: 'Create Asset',
      does: 'Validates all dynamic field requirements and registers the new asset.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Assets',
      caption: 'Company fixed-asset register with multi-dimensional lifecycle filters.',
    },
  ],
  related: ['asset/detail', 'asset-category', 'asset-assignment', 'asset-maintenance-plan'],
})
