import { defineGuide } from '../../schema.js'

/**
 * Vendor Types — src/app/(admin)/vendor-management/vendor-types/
 */
export default defineGuide({
  key: 'vendor-types',
  version: 1,
  updated: '2026-12-06',
  module: 'Vendor Management',
  title: 'Vendor Types',
  route: '/vendor-management/vendor-types',
  summary:
    'Define vendor categories and their custom attribute schemas (trade license, fleet size, certification tier) that expand automatically whenever a type is assigned to a vendor.',
  audience: 'Procurement administrators and vendor onboarding managers.',
  sections: [
    {
      title: 'System types and dynamic attributes',
      body: 'Each company receives starter **System** vendor types (Material Supplier, Subcontractor, Transporter, Service Provider) automatically. System types cannot be deleted — deactivate them instead if unused. Click a row to jump directly to all vendors carrying that type, or open **Attributes** on a row to define custom fields shown on vendor profiles.',
    },
  ],
  actions: [
    {
      anchor: 'vendor-types.list',
      label: 'Vendor Types table',
      does: 'Lists vendor types for the active company with code, description, attribute count, system flag, and status. Click any row to open the Vendors list filtered by that type.',
    },
    {
      anchor: 'vendor-types.list.create',
      label: 'Create Vendor Type',
      does: 'Opens the modal to add a new custom vendor type for the active company.',
      permission: 'create',
    },
    {
      anchor: 'vendor-types.list.search',
      label: 'Search',
      does: 'Searches vendor types by code or name.',
    },
    {
      anchor: 'vendor-types.filters',
      label: 'Filter bar',
      does: 'Filters vendor types by company and Active/Inactive status.',
    },
    {
      anchor: 'vendor-types.filters.company',
      label: 'Company filter',
      does: 'Switches the active company scope.',
    },
    {
      anchor: 'vendor-types.filters.is_active',
      label: 'Status filter',
      does: 'Filters between Active and Inactive vendor types.',
    },
    {
      anchor: 'vendor-types.filters.reset',
      label: 'Reset filters',
      does: 'Clears active filters and reloads all vendor types for the company.',
    },
    {
      anchor: 'vendor-types.create.submit',
      label: 'Create Vendor Type',
      does: 'Saves the new vendor type and generates its unique code.',
      permission: 'create',
    },
    {
      anchor: 'vendor-types.attributes',
      label: 'Manage Attributes modal',
      does: 'Lists, adds, or removes dynamic attributes (Text, Number, Date, Boolean, Select, Multi-select) attached to a vendor type.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'vendor-types.create.field.name',
      group: 'Create / Edit Vendor Type',
      label: 'Name',
      required: true,
      meaning: 'Human-readable name of the vendor type (e.g. Raw Material Supplier).',
    },
    {
      anchor: 'vendor-types.create.field.description',
      group: 'Create / Edit Vendor Type',
      label: 'Description',
      meaning: 'Optional note explaining when buyers should assign this vendor type.',
    },
    {
      anchor: 'vendor-types.create.field.is_active',
      group: 'Create / Edit Vendor Type',
      label: 'Active',
      meaning: 'Controls whether this type appears in dropdowns when onboarding or updating vendors.',
    },
    {
      anchor: 'vendor-types.attributes.field.key',
      group: 'Type Attributes',
      label: 'Key',
      required: true,
      meaning: 'Machine-readable snake_case identifier (e.g. trade_license) stored in vendor attribute values.',
    },
    {
      anchor: 'vendor-types.attributes.field.label',
      group: 'Type Attributes',
      label: 'Label',
      required: true,
      meaning: 'Field label displayed to buyers when filling out this vendor type.',
    },
    {
      anchor: 'vendor-types.attributes.field.data_type',
      group: 'Type Attributes',
      label: 'Type',
      required: true,
      meaning: 'Input widget type: Text, Number, Date, Boolean, Select, or Multi-select.',
    },
    {
      anchor: 'vendor-types.attributes.field.options',
      group: 'Type Attributes',
      label: 'Options',
      meaning: 'Comma-separated choices required when Type is Select or Multi-select.',
    },
  ],
  flows: [
    {
      id: 'create-vendor-type',
      title: 'Create a custom vendor type',
      steps: [
        {
          anchor: 'vendor-types.list.create',
          title: 'Open Create Vendor Type',
          text: 'Click **Create Vendor Type**.',
          next: 'click',
        },
        {
          anchor: 'vendor-types.create.field.name',
          title: 'Name the vendor type',
          text: 'Enter a clear name and optional description.',
        },
        {
          anchor: 'vendor-types.create.submit',
          title: 'Save the type',
          text: 'Click **Create Vendor Type**, then use the row **Attributes** action to attach custom fields.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Vendor Types',
      caption: 'All system and custom vendor types for the active company.',
    },
  ],
  related: ['vendors', 'vendors/detail'],
})
