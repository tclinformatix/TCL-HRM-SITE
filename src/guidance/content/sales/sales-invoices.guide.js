import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'sales-invoices',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Sales Invoices',
  route: '/sales-management/sales-invoices',
  summary:
    'Create sales invoices from dispatched deliveries, order lines, milestone percentages, or direct counter sales, track Mushak-6.3 VAT serials, and monitor due dates and open balances.',
  audience: 'Billing specialists, accounts receivable officers, and finance approvers.',
  actions: [
    {
      anchor: 'sales-invoices.filters',
      label: 'Filter invoices',
      does: 'Filter invoices by company, source, approval status, payment state, or search term.',
    },
    {
      anchor: 'sales-invoices.filters.erp_sales_invoice_source',
      label: 'Source filter',
      does: 'Narrows invoices by Single Delivery, Consolidated Deliveries, Order Lines, Milestone %, or Direct Walk-in.',
    },
    {
      anchor: 'sales-invoices.filters.erp_sales_invoice_status',
      label: 'Status filter',
      does: 'Filters by Draft, Pending approval, Rejected, Posted, Reversed, or Cancelled.',
    },
    {
      anchor: 'sales-invoices.filters.erp_sales_payment_status',
      label: 'Payment Status filter',
      does: 'Isolates Unpaid, Partially paid, and Paid invoices.',
    },
    {
      anchor: 'sales-invoices.list',
      label: 'Sales Invoices register',
      does: 'Shows invoice number, customer, source, due date (highlighting overdue), grand total, open balance, payment state, and status.',
    },
    {
      anchor: 'sales-invoices.list.create',
      label: 'New Invoice',
      does: 'Opens the invoice creation wizard for deliveries, order lines, milestone percentages, or direct walk-in sales.',
      permission: 'create',
    },
    {
      anchor: 'sales-invoices.create.submit',
      label: 'Create Draft Invoice',
      does: 'Generates a Draft invoice from selected deliveries or order lines ready for service-period setup and approval.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Sales Invoices Register',
      caption: 'Accounts receivable billing register across delivery-backed, milestone, and direct invoices.',
    },
  ],
  related: ['sales-invoices/detail', 'deliveries', 'collections', 'credit-notes', 'debit-notes'],
})
