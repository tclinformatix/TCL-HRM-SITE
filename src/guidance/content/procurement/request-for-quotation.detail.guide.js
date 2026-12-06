import { defineGuide } from '../../schema.js'

/**
 * RFQ Details — src/app/(admin)/procurement-management/request-for-quotation/[id]/
 */
export default defineGuide({
  key: 'request-for-quotation/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Request For Quotation Details',
  route: '/procurement-management/request-for-quotation/{id}',
  entry: {
    row: 'request-for-quotation.list',
    route: '/procurement-management/request-for-quotation',
  },
  summary:
    'Review RFQ metadata and invited vendors, adjust Draft line quantities, publish the RFQ to generate vendor quotation invitations, or jump straight into each supplier quotation.',
  audience: 'Procurement officers and buyers.',
  actions: [
    {
      anchor: 'request-for-quotation/detail.header',
      label: 'Publish, Edit & Cancel actions',
      does: 'Publish a Draft RFQ to invite suppliers, edit delivery/supplier settings, cancel an open RFQ, or review audit history.',
    },
    {
      anchor: 'request-for-quotation/detail.overview',
      label: 'RFQ overview & invited suppliers',
      does: 'Links to source Requisition/Raised Requisition and displays invited suppliers as clickable badges opening their quotations.',
    },
    {
      anchor: 'request-for-quotation/detail.lines',
      label: 'RFQ line items',
      does: 'Edit line quantities and descriptions while Draft or view item-level audit history.',
    },
    {
      anchor: 'request-for-quotation/detail.edit.submit',
      label: 'Save RFQ changes',
      does: 'Updates deadline, delivery location, invited suppliers, notes, and PO terms while Draft.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'RFQ Specifications & Line Items',
      caption: 'Invited supplier quotation pills, header metadata, and inline-editable Draft line items.',
    },
  ],
  related: ['request-for-quotation', 'supplier-quotation', 'comparative-statement'],
})
