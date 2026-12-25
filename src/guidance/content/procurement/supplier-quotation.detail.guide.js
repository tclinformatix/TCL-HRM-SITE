import { defineGuide } from '../../schema.js'

/**
 * Supplier Quotation Details — src/app/(admin)/procurement-management/supplier-quotation/[id]/
 */
export default defineGuide({
  key: 'supplier-quotation/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Supplier Quotation Details',
  route: '/procurement-management/supplier-quotation/{id}',
  entry: {
    row: 'supplier-quotation.list',
    route: '/procurement-management/supplier-quotation',
  },
  summary:
    'Enter or adjust vendor pricing, VAT %, AIT %, and discounts at both quotation header and line-item levels before submitting the quotation for Comparative Statement evaluation.',
  audience: 'Procurement officers and commercial evaluators.',
  actions: [
    {
      anchor: 'supplier-quotation/detail.header',
      label: 'Submit, Edit & Cancel actions',
      does: 'Submit Pending/Viewed quotations, edit header VAT/AIT/discount defaults, cancel invalid bids, or inspect audit history.',
    },
    {
      anchor: 'supplier-quotation/detail.overview',
      label: 'Quotation header & commercial terms',
      does: 'Displays linked RFQ, supplier details, currency and exchange rate, quotation/validity dates, and financial summary.',
    },
    {
      anchor: 'supplier-quotation/detail.lines',
      label: 'Quoted line items',
      does: 'Add missing RFQ lines, edit unit prices/VAT/AIT/discounts inline while editable, delete unneeded lines, or inspect line history.',
    },
    {
      anchor: 'supplier-quotation/detail.edit.submit',
      label: 'Save header tax & discount defaults',
      does: 'Applies updated header VAT %, AIT %, and discount across the quotation.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Supplier Quotation Pricing View',
      caption: 'Header commercial summary and inline-editable line pricing matrix.',
    },
  ],
  related: [
    'supplier-quotation',
    'request-for-quotation/detail',
    'comparative-statement',
  ],
})
