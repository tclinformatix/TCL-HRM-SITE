import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'receipt-management',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Receipts (AR)',
  route: '/accounting/receipt-management',
  summary:
    'Record customer collections, advances, security deposits, and refunds with optional receivable allocations, incoming cheque linking, maker-checker approval, and GL posting.',
  audience: 'Accounts receivable officers, cashiers, and finance approvers.',
  actions: [
    {
      anchor: 'receipt-management.filters',
      label: 'Receipt filters bar',
      does: 'Filter collections by company, lifecycle status, receipt type, and date window.',
    },
    {
      anchor: 'receipt-management.filters.company',
      label: 'Company switcher',
      does: 'Loads company bank accounts, customer/subsidiary entities, received cheques, and collection register rows.',
    },
    {
      anchor: 'receipt-management.hint',
      label: 'Maker-checker workflow tip',
      does: 'Explains opening a receipt to complete submit → approve → post transitions and review AR allocations.',
    },
    {
      anchor: 'receipt-management.list',
      label: 'Receipt register table',
      does: 'Review receipt numbers, types, payers, bank accounts, amounts, and approval states.',
    },
    {
      anchor: 'receipt-management.create',
      label: 'Create receipt',
      does: 'Record an incoming EFT, cash, RTGS/BEFTN, or cheque collection with optional invoice/IPC allocations.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Receipt Register',
      caption: 'Customer and advance receipt register scoped by company and status.',
    },
    {
      id: 'detail',
      title: 'Receipt Detail & AR Allocations',
      caption: 'Maker-checker approval controls, status history modal, bank/cheque leg summary, and receivable allocations.',
    },
  ],
  related: ['payment-management', 'voucher-management', 'cheque-management'],
})
