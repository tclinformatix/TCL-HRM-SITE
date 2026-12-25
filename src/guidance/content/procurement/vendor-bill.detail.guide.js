import { defineGuide } from '../../schema.js'

/**
 * Vendor Bill Details — src/app/(admin)/procurement-management/vendor-bill/[billId]/
 */
export default defineGuide({
  key: 'vendor-bill/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Procurement Management',
  title: 'Vendor Bill Details',
  route: '/procurement-management/vendor-bill/{billId}',
  entry: {
    row: 'vendor-bill.list',
    route: '/procurement-management/vendor-bill',
  },
  summary:
    'Inspect supplier invoice details, run live PO -> GRN -> Bill three-way matching and price variance breakdowns, submit drafts through ERP signatory approval, reverse posted bills, and manage payment holds.',
  audience: 'Accounts payable officers, procurement controllers, and treasury approvers.',
  actions: [
    {
      anchor: 'vendor-bill/detail.header',
      label: 'Match, Signatory & Lifecycle actions',
      does: 'Run 3-way match diagnostics, submit Draft bills for ERP signatory approval, process Signatory Approvals, edit Draft figures, or reverse Posted bills.',
    },
    {
      anchor: 'vendor-bill/detail.stats',
      label: 'Payable & Variance KPI strip',
      does: 'Summarizes total payable, remaining open AP balance, three-way match tolerance status, and settlement totals.',
    },
    {
      anchor: 'vendor-bill/detail.overview',
      label: 'Bill & Reference overview',
      does: 'Displays bill type, supplier, deep link to the source Purchase Order, invoice numbers/dates, match badge, and posted accounting voucher.',
    },
    {
      anchor: 'vendor-bill/detail.amounts',
      label: 'Financial amounts breakdown',
      does: 'Shows gross value, discounts, VAT, AIT withheld, PO adjustments, unplanned charges (PPV), price variance, credits/advances, and still-owed balance.',
    },
    {
      anchor: 'vendor-bill/detail.settlement',
      label: 'Payments & Payment Hold ledger',
      does: 'Chronological ledger of payments, advance adjustments, and debit notes applied against this Posted bill, plus payment-hold controls.',
    },
    {
      anchor: 'vendor-bill/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves changed header fields, line quantities/prices/discounts/taxes, and PO adjustment overrides onto a Draft Vendor Bill.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Vendor Bill & Three-Way Match Workspace',
      caption: 'Detailed three-way match breakdown, line taxes, AP amounts, and settlement hold history.',
    },
  ],
  related: [
    'vendor-bill',
    'vendor-adjustment/detail',
    'purchase-order/detail',
  ],
})
