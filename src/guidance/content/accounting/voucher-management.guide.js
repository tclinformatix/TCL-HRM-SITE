import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'voucher-management',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Voucher Management',
  route: '/accounting/voucher-management',
  summary:
    'Create, review, bulk-upload lines, approve/revise, post, reverse, and archive double-entry journal vouchers across Single and Multi-COA entities.',
  audience: 'Accountants, financial controllers, and audit signatories.',
  actions: [
    {
      anchor: 'voucher-management.filters',
      label: 'Voucher filter controls',
      does: 'Filter vouchers by company, voucher type (journal), multi-select statuses, system/manual origin, and date range.',
    },
    {
      anchor: 'voucher-management.filters.company',
      label: 'Company switcher',
      does: 'Loads company journals, fiscal periods, currencies, COA structure, and voucher register rows.',
    },
    {
      anchor: 'voucher-management.hint',
      label: 'Voucher drill-down guidance',
      does: 'Explains clicking any voucher row to open its line-item editor, bulk upload, and workflow actions.',
    },
    {
      anchor: 'voucher-management.list',
      label: 'All vouchers register',
      does: 'Inspect debit/credit totals, origin badge, lifecycle status, exports, and audit history.',
    },
    {
      anchor: 'voucher-management.create',
      label: 'Create voucher entry',
      does: 'Create a new draft journal voucher header with auto-assigned fiscal period, default currency, and optional Multi-COA context.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Voucher Management Register',
      caption: 'Filterable list of manual and auto-generated journal vouchers.',
    },
    {
      id: 'details',
      title: 'Voucher Lines & Signatory Approval',
      caption: 'Double-entry inline line editor, Excel bulk upload, supporting attachments, and revise/submit/reverse actions.',
    },
  ],
  related: ['voucher-type-management', 'payment-management', 'receipt-management'],
})
