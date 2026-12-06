import { defineGuide } from '../../schema.js'

/**
 * Purchase Orders — src/app/(admin)/procurement-management/purchase-order/
 */
export default defineGuide({
  key: 'purchase-order',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Purchase Orders',
  route: '/procurement-management/purchase-order',
  summary:
    'Issue supplier or employee-reimbursement purchase orders directly, from approved requisitions, or from Raised Requisitions for PO; monitor PO-level adjustments, fulfillment status, and ERP signatory approvals.',
  audience: 'Procurement buyers, store/site coordinators, finance controllers, and approvers.',
  actions: [
    {
      anchor: 'purchase-order.filters',
      label: 'Filter purchase orders',
      does: 'Narrow the PO register by company, status, supplier, source RFQ, raised requisition, creation mode, settlement flow, and date range.',
    },
    {
      anchor: 'purchase-order.list',
      label: 'Purchase Orders table',
      does: 'Displays PO number, supplier/buyer, creation mode, grand total, approval status, delivery date, and quick navigation to the PO detail workspace.',
    },
    {
      anchor: 'purchase-order.list.create',
      label: 'Create Purchase Order',
      does: 'Opens the PO composer supporting Direct Purchase (Supplier AP or Employee Cash-Memo Shop Bills), From Requisition, and From Raised PO modes with per-line VAT/AIT/discounts and PO-level adjustments.',
      permission: 'create',
    },
    {
      anchor: 'purchase-order.create.submit',
      label: 'Save Purchase Order',
      does: 'Validates all line items, shop bills, adjustments, and terms, creates the Draft PO, and navigates directly to its detail workspace.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Purchase Order Register',
      caption: 'Filterable multi-flow PO queue with Direct, Requisition, Raised PO, and Employee Reimbursement orders.',
    },
  ],
  related: [
    'purchase-order/detail',
    'raised-requisitions-for-purchase',
    'comparative-statement',
    'request-for-quotation',
  ],
})
