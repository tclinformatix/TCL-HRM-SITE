import { defineGuide } from '../../schema.js'

/**
 * Vendors — src/app/(admin)/vendor-management/vendors/
 */
export default defineGuide({
  key: 'vendors',
  version: 1,
  updated: '2026-12-06',
  module: 'Vendor Management',
  title: 'Vendors',
  route: '/vendor-management/vendors',
  summary:
    'Maintain the company’s full supplier and local-shop directory with vendor types, dynamic attributes, bank details, and deliverable item/service capabilities.',
  audience: 'Procurement officers, buyers, accounts payable staff, and site engineers.',
  sections: [
    {
      title: 'Full suppliers vs local shops',
      body: 'A **Full Supplier** requires office address and bank details so the company can raise credit Purchase Orders and settle bills through Accounts Payable. A **Local Shop** needs only a name (often quick-added during cash direct purchases) and can be upgraded to a full supplier later by unticking **Local shop** and completing its bank profile.',
    },
  ],
  actions: [
    {
      anchor: 'vendors.list',
      label: 'Vendors table',
      does: 'Lists vendors for the active company with code, contact info, local-shop badge, assigned type codes, country, origin, and status. Click a row to open its full profile.',
    },
    {
      anchor: 'vendors.list.create',
      label: 'Add Vendor',
      does: 'Opens the form to create a new vendor along with its vendor types, dynamic attributes, capabilities, and bank details in one save.',
      permission: 'create',
    },
    {
      anchor: 'vendors.list.search',
      label: 'Search',
      does: 'Searches vendors by name, vendor code, phone number, email, or representative.',
    },
    {
      anchor: 'vendors.filters',
      label: 'Filter bar',
      does: 'Narrows the directory by company, vendor type, vendor kind (local shop vs full supplier), origin (local vs foreign), and active status.',
    },
    {
      anchor: 'vendors.filters.company',
      label: 'Company filter',
      does: 'Switches the active company scope.',
    },
    {
      anchor: 'vendors.filters.erp_vendor_type',
      label: 'Vendor Type filter',
      does: 'Filters vendors assigned to a specific vendor type.',
    },
    {
      anchor: 'vendors.filters.erp_vendor_local_shop',
      label: 'Vendor Kind filter',
      does: 'Switches between Local shops and Full suppliers.',
    },
    {
      anchor: 'vendors.filters.erp_vendor_origin',
      label: 'Origin filter',
      does: 'Filters between Local and Foreign suppliers.',
    },
    {
      anchor: 'vendors.filters.is_active',
      label: 'Status filter',
      does: 'Filters between Active and Inactive vendors.',
    },
    {
      anchor: 'vendors.filters.reset',
      label: 'Reset filters',
      does: 'Clears all active filters and reloads the company vendor list.',
    },
    {
      anchor: 'vendors.create.submit',
      label: 'Add Vendor',
      does: 'Saves the vendor profile, type assignments, and capability tags atomically.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'vendors.create.field.vendor_name',
      group: 'Basic Information',
      label: 'Vendor Name',
      required: true,
      meaning: 'Unique legal or trading name of the vendor within the company.',
    },
    {
      anchor: 'vendors.create.field.country',
      group: 'Basic Information',
      label: 'Country',
      meaning: 'Country of origin or registration.',
    },
    {
      anchor: 'vendors.create.field.contact_no',
      group: 'Basic Information',
      label: 'Contact No',
      meaning: 'Primary telephone or mobile number.',
    },
    {
      anchor: 'vendors.create.field.email',
      group: 'Basic Information',
      label: 'Email',
      meaning: 'Primary email address for RFQs and Purchase Orders.',
    },
    {
      anchor: 'vendors.create.field.representative',
      group: 'Basic Information',
      label: 'Representative',
      meaning: 'Key account contact person at the vendor.',
    },
    {
      anchor: 'vendors.create.field.office_address',
      group: 'Basic Information',
      label: 'Office Address',
      meaning: 'Required for full suppliers; optional when Local shop is ticked.',
    },
    {
      anchor: 'vendors.create.field.flags',
      group: 'Basic Information',
      label: 'Vendor Flags',
      meaning: 'Marks whether the vendor is Foreign, Active, or a lightweight Local shop.',
    },
    {
      anchor: 'vendors.create.field.vendor_types',
      group: 'Vendor Types',
      label: 'Vendor Types',
      meaning: 'Select one or more types; each type’s custom attributes expand inline immediately.',
    },
    {
      anchor: 'vendors.create.field.categories',
      group: 'Delivers',
      label: 'Item Categories & Sub-categories',
      meaning: 'Broad catalogue groups this vendor can supply for RFQ capability matching.',
    },
    {
      anchor: 'vendors.create.field.items',
      group: 'Delivers',
      label: 'Items & Services',
      meaning: 'Specific searchable items or services this vendor supplies.',
    },
    {
      anchor: 'vendors.create.field.bank_name',
      group: 'Bank Details',
      label: 'Bank Details',
      meaning: 'Bank, branch, account name, account number, and routing number (required for full suppliers).',
    },
  ],
  flows: [
    {
      id: 'add-vendor',
      title: 'Onboard a new vendor',
      steps: [
        {
          anchor: 'vendors.list.create',
          title: 'Open Add Vendor',
          text: 'Click **Add Vendor**.',
          next: 'click',
        },
        {
          anchor: 'vendors.create.field.vendor_name',
          title: 'Fill basic details',
          text: 'Enter the vendor name, contact info, and tick **Local shop** if bank details are not needed yet.',
        },
        {
          anchor: 'vendors.create.field.vendor_types',
          title: 'Assign types and capabilities',
          text: 'Pick vendor types (filling any required custom attributes) and tag items or categories the vendor delivers.',
        },
        {
          anchor: 'vendors.create.submit',
          title: 'Save vendor',
          text: 'Click **Add Vendor** to create the profile in one atomic save.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Vendors',
      caption: 'Company vendor directory with System B type, kind, origin, and status filters.',
    },
  ],
  related: ['vendor-types', 'vendors/detail'],
})
