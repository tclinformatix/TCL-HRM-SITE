import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'payment-management',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Payments (AP)',
  route: '/accounting/payment-management',
  summary:
    'Disburse vendor, employee, tax, utility, and project payments with oldest-first FIFO bill waterfall planning, supplier advances, AIT withholding, cheque issuance, and signatory approval.',
  audience: 'Accounts payable officers, treasury operators, and finance approvers.',
  actions: [
    {
      anchor: 'payment-management.filters',
      label: 'Payment filters bar',
      does: 'Filter the payment register by company, lifecycle status, payment type, and date range.',
    },
    {
      anchor: 'payment-management.filters.company',
      label: 'Company selector',
      does: 'Scopes lookup sources (bank accounts, suppliers, employees, POs, projects) and payments to the selected company.',
    },
    {
      anchor: 'payment-management.hint',
      label: 'Payment lifecycle notice',
      does: 'Guides users to open a payment to execute submit → approve → release → post or reverse transitions.',
    },
    {
      anchor: 'payment-management.list',
      label: 'Payment register table',
      does: 'Inspect payment numbers, types, payees, bank accounts, amounts, status badges, and audit trails.',
    },
    {
      anchor: 'payment-management.create',
      label: 'Create payment',
      does: 'Plan FIFO or manual bill allocations, record supplier or employee advances, and select cheque/EFT disbursement.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Payment Register',
      caption: 'Accounts payable payment list with status, type, and company filtering.',
    },
    {
      id: 'detail',
      title: 'Payment Detail & P2P Trace',
      caption: 'Full Requisition → PO → GRN → Vendor Bill trace, signatory card, and confirmed release/post actions.',
    },
  ],
  related: ['voucher-management', 'receipt-management', 'cheque-management'],
})
