import { defineGuide } from '../../schema.js'

/**
 * Vendor Details — src/app/(admin)/vendor-management/vendors/[id]/
 */
export default defineGuide({
  key: 'vendors/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Vendor Management',
  title: 'Vendor Details',
  route: '/vendor-management/vendors/{vendor}',
  entry: {
    row: 'vendors.list',
    route: '/vendor-management/vendors',
  },
  summary:
    'Review a vendor’s complete contact, banking, and tax profile, inspect audit history, manage assigned vendor types and custom attributes, and configure item-level pricing, lead times, and preferred status.',
  audience: 'Procurement officers, buyers, and accounts payable staff.',
  sections: [
    {
      title: 'Managing types and sourcing metadata',
      body: 'Use the **Types** tab to assign additional vendor types or update their dynamic attribute values directly. Use the **Capabilities** tab to star preferred suppliers, set quoted prices and lead times, or sync item-level links back to Inventory’s Item-Supplier directory. To add or remove delivered items/categories, open **Edit** from the header.',
    },
  ],
  actions: [
    {
      anchor: 'vendors/detail.header',
      label: 'Vendor header & actions',
      does: 'Shows the vendor name, code, company, active status badge, and **Edit** / **History** actions.',
    },
    {
      anchor: 'vendors/detail.stats',
      label: 'Vendor summary KPIs',
      does: 'Displays Vendor Kind (Full Supplier vs Local Shop), Origin (Local vs Foreign), Assigned Types count, and Capabilities count.',
    },
    {
      anchor: 'vendors/detail.overview',
      label: 'Contact & Address',
      does: 'Displays phone number, email, representative, country, and office address.',
    },
    {
      anchor: 'vendors/detail.banking',
      label: 'Bank & Tax Registration',
      does: 'Displays bank, branch, account name/number, routing number, TIN, and BIN.',
    },
    {
      anchor: 'vendors/detail.tags',
      label: 'Types & Capabilities Summary',
      does: 'Shows capsule badges for every assigned vendor type and tagged deliverable.',
    },
    {
      anchor: 'vendors/detail.tab.types',
      label: 'Types tab',
      does: 'Switches to the assigned vendor types table where you can assign new types, edit custom attribute values, or unassign a type.',
    },
    {
      anchor: 'vendors/detail.tab.capabilities',
      label: 'Capabilities tab',
      does: 'Switches to the vendor capabilities table where you can toggle Preferred status, edit price and lead time, or remove a capability.',
    },
    {
      anchor: 'vendors/detail.types-table',
      label: 'Assigned Vendor Types table',
      does: 'Lists each assigned vendor type with its dynamic attribute values and row edit/unassign actions.',
    },
    {
      anchor: 'vendors/detail.capabilities-table',
      label: 'Vendor Capabilities table',
      does: 'Lists tagged items, services, categories, and custom capabilities with Preferred star toggle, lead time, price, and notes.',
    },
    {
      anchor: 'vendors/detail.edit.submit',
      label: 'Update Vendor',
      does: 'Saves edits to the vendor profile, types, capabilities, and bank details.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Vendor Details',
      caption: 'Vendor overview, banking profile, assigned types, and sourcing capabilities.',
    },
  ],
  related: ['vendors', 'vendor-types'],
})
