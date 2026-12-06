import { defineGuide } from '../../schema.js'

/**
 * Request For Quotation (RFQ) — src/app/(admin)/procurement-management/request-for-quotation/
 */
export default defineGuide({
  key: 'request-for-quotation',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Request For Quotation (RFQ)',
  route: '/procurement-management/request-for-quotation',
  summary:
    'Create RFQs from Raised Requisitions or existing Purchase Orders, match capable vendors automatically, set submission deadlines, and publish requests for supplier bids.',
  audience: 'Procurement officers, sourcing specialists, and buyers.',
  actions: [
    {
      anchor: 'request-for-quotation.filters',
      label: 'Filter RFQs',
      does: 'Filter RFQs by company, status, supplier, raised requisition, PO, and date range.',
    },
    {
      anchor: 'request-for-quotation.list',
      label: 'RFQs table',
      does: 'Displays RFQ number, linked requisition/PO, supplier and quotation counts, delivery deadline, and lifecycle status.',
    },
    {
      anchor: 'request-for-quotation.list.create',
      label: 'Create RFQ',
      does: 'Opens the RFQ wizard to choose Requisition or PO mode, review capable vendors, select invited suppliers, and set delivery details.',
      permission: 'create',
    },
    {
      anchor: 'request-for-quotation.create.submit',
      label: 'Raise RFQ',
      does: 'Creates the Draft RFQ and opens its detail page so lines can be refined and published to suppliers.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Request For Quotation Register',
      caption: 'Filterable list of RFQs across Draft, Published, and Cancelled states.',
    },
  ],
  related: [
    'request-for-quotation/detail',
    'raised-requisitions-for-purchase',
    'supplier-quotation',
    'comparative-statement',
  ],
})
