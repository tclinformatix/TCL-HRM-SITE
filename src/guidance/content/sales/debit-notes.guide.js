import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'debit-notes',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Debit Notes',
  route: '/sales-management/debit-notes',
  summary:
    'Raise customer debit notes for price adjustments or additional recoverable charges, monitor due dates and open receivable balances, and route approvals through ERP Signatory.',
  audience: 'AR accountants, commercial officers, and finance approvers.',
  actions: [
    {
      anchor: 'debit-notes.filters',
      label: 'Filter debit notes',
      does: 'Filter debit notes by company, reason, approval status, or search text.',
    },
    {
      anchor: 'debit-notes.filters.erp_sales_debit_note_reason',
      label: 'Reason filter',
      does: 'Narrows by Price adjustment, Additional charge, or Other.',
    },
    {
      anchor: 'debit-notes.filters.erp_sales_note_status',
      label: 'Status filter',
      does: 'Filters by Draft, Pending approval, Rejected, Posted, Reversed, or Cancelled.',
    },
    {
      anchor: 'debit-notes.list',
      label: 'Debit Notes register',
      does: 'Lists note number, customer, reason, due date, open receivable amount, and workflow status.',
    },
    {
      anchor: 'debit-notes.list.create',
      label: 'New Debit Note',
      does: 'Opens the debit note composer.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Debit Notes Register',
      caption: 'Receivable upward adjustments tracked alongside invoices in Collections.',
    },
  ],
  related: ['debit-notes/detail', 'sales-invoices', 'collections'],
})
