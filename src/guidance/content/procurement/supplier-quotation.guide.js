import { defineGuide } from '../../schema.js'

/**
 * Supplier Quotation — src/app/(admin)/procurement-management/supplier-quotation/
 */
export default defineGuide({
  key: 'supplier-quotation',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Supplier Quotation',
  route: '/procurement-management/supplier-quotation',
  summary:
    'Track vendor bids created from published RFQs, filter by RFQ, supplier, or quotation status, and open individual quotations to enter line prices, VAT, AIT, and discounts.',
  audience: 'Procurement officers, commercial evaluators, and buyers.',
  actions: [
    {
      anchor: 'supplier-quotation.filters',
      label: 'Filter supplier quotations',
      does: 'Filter quotations by company, source RFQ, supplier, status, and date range.',
    },
    {
      anchor: 'supplier-quotation.list',
      label: 'Supplier Quotations table',
      does: 'Displays quotation number, linked RFQ, supplier details, grand total, line item count, and status. Click a row to price and submit the quotation.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Supplier Quotations Register',
      caption: 'Filterable list of vendor bids across Pending, Viewed, Submitted, and Cancelled states.',
    },
  ],
  related: [
    'supplier-quotation/detail',
    'request-for-quotation',
    'comparative-statement',
  ],
})
