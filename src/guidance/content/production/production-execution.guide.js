import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'production-execution',
  version: 1,
  updated: '2026-12-07',
  module: 'Production Management',
  title: 'Production Execution',
  route: '/production-management/production-execution',
  summary:
    'Browse company-wide material issues and returns, shop-floor operation logs (labour & machine hours absorbed), and finished-output receipts from a unified three-tab register.',
  audience: 'Shop-floor coordinators, storekeepers, and QC inspectors.',
  actions: [
    {
      anchor: 'production-execution.filters',
      label: 'Filter execution logs',
      does: 'Filter by company, document number, order, kind, or posting/QC status across the active execution tab.',
    },
    {
      anchor: 'production-execution.filters.erp_prod_issue_kind',
      label: 'Issue / Return kind filter',
      does: 'Narrows issues to Issues to production or Returns from production.',
    },
    {
      anchor: 'production-execution.filters.erp_prod_issue_status',
      label: 'Execution status filter',
      does: 'Filters execution documents by workflow status.',
    },
    {
      anchor: 'production-execution.list',
      label: 'Execution entries table',
      does: 'Click Issues or Logs to open their Production Order, or click Receipts to open the Production Receipt inspection page.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Execution Register (Issues, Logs, Receipts)',
      caption: 'Central ledger of shop-floor postings across all active orders.',
    },
  ],
  related: ['production-execution/detail', 'production-orders', 'production-orders/detail'],
})
