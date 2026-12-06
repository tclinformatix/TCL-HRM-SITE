import { defineGuide } from '../../schema.js'

/**
 * Purchase Order Details — src/app/(admin)/procurement-management/purchase-order/[id]/
 */
export default defineGuide({
  key: 'purchase-order/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Purchase Order Details',
  route: '/procurement-management/purchase-order/{id}',
  entry: {
    row: 'purchase-order.list',
    route: '/procurement-management/purchase-order',
  },
  summary:
    'Inspect commercial terms, line items, and tax/adjustment waterfalls; submit or resubmit POs for ERP Signatory approval; assign deferred suppliers; track GRN fulfillment, budgets, accounting bills, employee settlements, and downstream material consumption.',
  audience: 'Procurement buyers, receiving teams, finance reviewers, and ERP signatories.',
  actions: [
    {
      anchor: 'purchase-order/detail.header',
      label: 'Workflow, Signatory, RFQ, Supplier & Export actions',
      does: 'Submit Draft or resubmit Rejected POs for signatory approval, assign a deferred supplier during Pending Approval, raise a companion RFQ, inspect status history logs, or export PDF/Excel copies.',
    },
    {
      anchor: 'purchase-order/detail.stats',
      label: 'Order KPI tiles',
      does: 'Summarizes net payable, lines total, input VAT vs withheld AIT totals, and expected delivery date at a glance.',
    },
    {
      anchor: 'purchase-order/detail.overview',
      label: 'PO Overview & Commercial Terms',
      does: 'Displays supplier/employee settlement info, linked requisition/RFQ/intercompany references, currencies, default VAT/AIT rates, PO adjustments, and saved Commercial Terms comparison.',
    },
    {
      anchor: 'purchase-order/detail.lines',
      label: 'Line Items grid',
      does: 'Add, inline-edit, remove, or restore excluded line items while Draft/Rejected; inspect per-line VAT/AIT breakdowns, item price history, and stock unit costs.',
    },
    {
      anchor: 'purchase-order/detail.summary',
      label: 'Order Financial Summary',
      does: 'Shows the cost-composition bar, line tax rate reconciliation against PO defaults, and the full waterfall from gross value down to net payable.',
    },
    {
      anchor: 'purchase-order/detail.tab.accounting',
      label: 'Accounting & Bills tab',
      does: 'Reviews posted vendor bills, advances, and GL accounting impact generated from this Purchase Order.',
    },
    {
      anchor: 'purchase-order/detail.tab.budget',
      label: 'Budget & Price Intelligence tab',
      does: 'Compares PO commitments against department/project budgets and benchmarks item unit prices against historical purchases.',
    },
    {
      anchor: 'purchase-order/detail.tab.consumption',
      label: 'Issues & Transfers tab',
      does: 'Traces downstream Material Issues and Stock Transfers consuming items received under this PO.',
    },
    {
      anchor: 'purchase-order/detail.edit.submit',
      label: 'Save PO Changes',
      does: 'Saves header, delivery, currency, optional default-rate propagation to editable lines, PO-level adjustments, and rich-text commercial terms.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Purchase Order Workspace',
      caption: 'Full commercial, signatory, line-item, financial waterfall, and downstream fulfillment hub.',
    },
  ],
  related: [
    'purchase-order',
    'raised-requisitions-for-purchase/detail',
    'comparative-statement/detail',
  ],
})
