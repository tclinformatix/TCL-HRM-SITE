import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'quotations/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Quotation Details',
  route: '/sales-management/quotations/{id}',
  entry: {
    row: 'quotations.list',
    route: '/sales-management/quotations',
  },
  summary:
    'Review line pricing, export quotation PDFs, submit for ERP signatory approval, create revisions, mark lost reasons, or convert remaining quantities into a Sales Order.',
  audience: 'Sales executives and sales approvers.',
  actions: [
    {
      anchor: 'quotations/detail.header',
      label: 'PDF, Approval & Conversion actions',
      does: 'Print quotation PDF, submit for approval, create next revision, mark lost, convert to sales order, or inspect signatory progress.',
    },
    {
      anchor: 'quotations/detail.overview',
      label: 'Quotation header card',
      does: 'Shows customer, reference, validity window, payment term, price list, salesperson, shipping site, and approval details.',
    },
    {
      anchor: 'quotations/detail.lines',
      label: 'Quoted lines & ordered progress',
      does: 'Lists item quantities, discounts, VAT, totals, and how much of each line has already been converted to sales orders.',
    },
    {
      anchor: 'quotations/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves edits on Draft or Rejected quotations.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Quotation Workspace',
      caption: 'Revisions, converted sales orders, totals, and line-level conversion tracking.',
    },
  ],
  related: ['quotations', 'sales-orders', 'sales-orders/detail'],
})
