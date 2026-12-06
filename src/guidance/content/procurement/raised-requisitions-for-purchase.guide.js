import { defineGuide } from '../../schema.js'

/**
 * Raised Requisitions For Purchase — src/app/(admin)/procurement-management/raised-requisitions-for-purchase/
 */
export default defineGuide({
  key: 'raised-requisitions-for-purchase',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Raised Requisitions For Purchase',
  route: '/procurement-management/raised-requisitions-for-purchase',
  summary:
    'Queue of approved requisitions handed over from Inventory/Site teams to Procurement for sourcing via RFQs or direct Purchase Orders.',
  audience: 'Procurement officers, buyers, and supply chain coordinators.',
  actions: [
    {
      anchor: 'raised-requisitions-for-purchase.filters',
      label: 'Filter sourcing queue',
      does: 'Filter raised requisitions by company, sourcing status, requisition number, and date range.',
    },
    {
      anchor: 'raised-requisitions-for-purchase.list',
      label: 'Raised Requisitions table',
      does: 'Shows requisition number, project, ordering/receiving progress, item count, and remarks. Click a row to open sourcing details.',
    },
    {
      anchor: 'raised-requisitions-for-purchase.list.create',
      label: 'Raise Requisition for PO',
      does: 'Select an approved requisition and either raise the entire requisition or pick specific line items for procurement.',
      permission: 'create',
    },
    {
      anchor: 'raised-requisitions-for-purchase.create.submit',
      label: 'Confirm raise',
      does: 'Submits the entire requisition or selected lines into the procurement sourcing queue.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Raised Requisitions Queue & Summary',
      caption: 'Summary counters and filterable table of approved requisitions ready for RFQ or PO creation.',
    },
  ],
  related: [
    'raised-requisitions-for-purchase/detail',
    'approved-requisitions',
    'request-for-quotation',
  ],
})
