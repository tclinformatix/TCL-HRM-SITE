import { defineGuide } from '../../schema.js'

/**
 * Raised Requisition Details — src/app/(admin)/procurement-management/raised-requisitions-for-purchase/[id]/
 */
export default defineGuide({
  key: 'raised-requisitions-for-purchase/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Raised Requisition Details',
  route: '/procurement-management/raised-requisitions-for-purchase/{id}',
  entry: {
    row: 'raised-requisitions-for-purchase.list',
    route: '/procurement-management/raised-requisitions-for-purchase',
  },
  summary:
    'Inspect raised line items, ordering and receiving progress, and launch an RFQ or direct Purchase Order directly from this sourcing record.',
  audience: 'Procurement officers and buyers.',
  actions: [
    {
      anchor: 'raised-requisitions-for-purchase/detail.header',
      label: 'Sourcing & Header actions',
      does: 'Launch **Raise RFQ** or **Create Purchase Order**, edit remarks, delete unreferenced records, or inspect status audit history.',
    },
    {
      anchor: 'raised-requisitions-for-purchase/detail.overview',
      label: 'Requisition & project overview',
      does: 'Links to the underlying Requisition and Project alongside order/receive status badges and remarks.',
    },
    {
      anchor: 'raised-requisitions-for-purchase/detail.lines',
      label: 'Raised line items',
      does: 'Lists each raised item with quantities, unit prices, computed totals, and per-line order/receive status.',
    },
    {
      anchor: 'raised-requisitions-for-purchase/detail.edit.submit',
      label: 'Save remarks',
      does: 'Updates the remarks attached to this raised requisition.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Raised Requisition Sourcing Detail',
      caption: 'One-click Raise RFQ and Create PO shortcuts above the raised line items breakdown.',
    },
  ],
  related: [
    'raised-requisitions-for-purchase',
    'request-for-quotation',
    'requisition-list/detail',
  ],
})
