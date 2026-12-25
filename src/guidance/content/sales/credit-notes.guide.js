import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'credit-notes',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Credit Notes',
  route: '/sales-management/credit-notes',
  summary:
    'Issue free-standing or invoice/return-linked credit notes for goods returned, price adjustments, rebates, or allowances, and track unapplied customer credits available in Collections.',
  audience: 'AR accountants, commercial managers, and finance approvers.',
  actions: [
    {
      anchor: 'credit-notes.filters',
      label: 'Filter credit notes',
      does: 'Filter credit notes by company, reason, approval status, or search text.',
    },
    {
      anchor: 'credit-notes.filters.erp_sales_credit_note_reason',
      label: 'Reason filter',
      does: 'Narrows the list by Goods returned, Price adjustment, Rebate / allowance, or Other.',
    },
    {
      anchor: 'credit-notes.filters.erp_sales_note_status',
      label: 'Status filter',
      does: 'Filters by Draft, Pending approval, Rejected, Posted, Reversed, or Cancelled.',
    },
    {
      anchor: 'credit-notes.list',
      label: 'Credit Notes register',
      does: 'Shows note number, customer, reason, source invoice, total value, unapplied balance, and status.',
    },
    {
      anchor: 'credit-notes.list.create',
      label: 'New Credit Note',
      does: 'Opens the free-standing credit note composer.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Credit Notes Register',
      caption: 'AR credit memos awaiting approval, applied to invoices, or holding unapplied credit.',
    },
  ],
  related: ['credit-notes/detail', 'sales-invoices', 'sales-returns', 'collections'],
})
