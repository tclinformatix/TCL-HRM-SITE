import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'bank-reconciliation',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Bank Reconciliation',
  route: '/accounting/bank-reconciliation',
  summary:
    'Import bank statements (CSV/XLSX/MT940/OFX), match ledger postings with statement lines, review clearing differences, and manage reconciliation batches.',
  audience: 'Treasury accountants, controllers, and audit reviewers.',
  actions: [
    {
      anchor: 'bank-reconciliation.tabs',
      label: 'Reconciliation workspace tabs',
      does: 'Switch between Manual Reconcile Workbench, Bank Statements, and Saved Reconciliations.',
    },
    {
      anchor: 'bank-reconciliation.filters',
      label: 'Reconciliation filters',
      does: 'Select company, bank account, date range, and reconciliation state.',
    },
    {
      anchor: 'bank-reconciliation.filters.company',
      label: 'Company selector',
      does: 'Reloads available bank accounts and statement/ledger items for the chosen company.',
    },
    {
      anchor: 'bank-reconciliation.manual.kpis',
      label: 'Live reconciliation KPI summary',
      does: 'Displays bank statement balance, book GL balance, matched/unreconciled totals, and net difference.',
    },
    {
      anchor: 'bank-reconciliation.list',
      label: 'Reconciliation register',
      does: 'View statement lines, matched voucher postings, bulk reconcile/unreconcile actions, and exports.',
    },
  ],
  screens: [
    {
      id: 'manual',
      title: 'Manual Reconcile Workbench',
      caption: 'Interactive matching workspace with live GL vs statement variance KPIs.',
    },
    {
      id: 'statements',
      title: 'Imported Bank Statements',
      caption: 'Upload, parse, inspect line items, and export bank statements.',
    },
  ],
  related: ['bank-management', 'cheque-management', 'cash-management'],
})
