import { defineGuide } from '../../schema.js'

/**
 * Vendor Adjustments — src/app/(admin)/procurement-management/vendor-adjustment/
 */
export default defineGuide({
  key: 'vendor-adjustment',
  version: 1,
  updated: '2026-12-07',
  module: 'Procurement Management',
  title: 'Vendor Adjustments',
  route: '/procurement-management/vendor-adjustment',
  summary:
    'Apply supplier advances and AP credit balances against posted vendor bills, use server-suggested recovery allocations, and route adjustments through signatory or maker-checker approval and GL posting.',
  audience: 'Accounts payable accountants, finance reviewers, and treasury approvers.',
  actions: [
    {
      anchor: 'vendor-adjustment.filters',
      label: 'Filter vendor adjustments',
      does: 'Filter adjustments by company, workflow status, supplier, and adjustment date range.',
    },
    {
      anchor: 'vendor-adjustment.list',
      label: 'Vendor Adjustments table',
      does: 'Lists adjustment numbers (including system-suggested drafts), supplier, date, total credit used, and approval/posting status.',
    },
    {
      anchor: 'vendor-adjustment.list.create',
      label: 'New Vendor Adjustment',
      does: 'Select a supplier holding open credits/advances, preview open posted bills, auto-suggest recovery lines, and allocate credit amounts.',
      permission: 'create',
    },
    {
      anchor: 'vendor-adjustment.create.submit',
      label: 'Create draft',
      does: 'Validates available credit limits and saves the Draft Vendor Adjustment.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Vendor Adjustment Queue',
      caption: 'Review manual and system-suggested advance/credit allocations across Draft, Approved, and Posted states.',
    },
  ],
  related: [
    'vendor-adjustment/detail',
    'vendor-bill',
  ],
})
