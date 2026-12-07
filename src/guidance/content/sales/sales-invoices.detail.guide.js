import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'sales-invoices/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Sales Invoice Details',
  route: '/sales-management/sales-invoices/{id}',
  entry: {
    row: 'sales-invoices.list',
    route: '/sales-management/sales-invoices',
  },
  summary:
    'Review Mushak-6.3 VAT invoices, configure deferred-revenue service periods, route drafts through ERP signatory approval, issue credit/debit notes, accept goods returns, and inspect line margins.',
  audience: 'AR accountants, commercial approvers, and finance controllers.',
  actions: [
    {
      anchor: 'sales-invoices/detail.header',
      label: 'Mushak-6.3, Signatory & Post-billing actions',
      does: 'Print Mushak-6.3 PDF, set deferred service periods, submit for ERP signatory approval, reverse posted invoices, raise credit/debit notes or goods returns, or jump to Collections.',
    },
    {
      anchor: 'sales-invoices/detail.stats',
      label: 'Receivable & Settlement KPI strip',
      does: 'Shows total billed value (with FX rate when applicable), settled amount, open balance, overdue warning, and posted voucher.',
    },
    {
      anchor: 'sales-invoices/detail.overview',
      label: 'Invoice & Statutory summary',
      does: 'Displays customer, payment term, due date, Mushak-6.3 serial, sales order, warehouse, and inter-company buyer bill link.',
    },
    {
      anchor: 'sales-invoices/detail.tabs',
      label: 'Lines, Deliveries, Settlements & Margin',
      does: 'Inspect billed lines and service periods, linked delivery challans, applied settlements/FX differences, and per-line revenue vs. COGS margin.',
    },
    {
      anchor: 'sales-invoices/detail.edit.submit',
      label: 'Save Direct Invoice Edits',
      does: 'Updates header and line items on an editable Direct invoice.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Sales Invoice Workspace',
      caption: 'Mushak-6.3 output VAT details, signatory workflow, settlement ledger, and margin breakdown.',
    },
  ],
  related: ['sales-invoices', 'collections', 'credit-notes/detail', 'debit-notes/detail'],
})
