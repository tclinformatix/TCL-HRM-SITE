import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'electronic-banking',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Electronic Banking',
  route: '/accounting/electronic-banking',
  summary:
    'Generate EFT batch files from released payments and track transmission, bank acknowledgement, settlement references, and rejections.',
  audience: 'Treasury officers, payment clerks, and finance managers.',
  actions: [
    {
      anchor: 'electronic-banking.filters',
      label: 'Filter bar',
      does: 'Filter EFT batches by company, lifecycle status, or search text.',
    },
    {
      anchor: 'electronic-banking.filters.company',
      label: 'Company switcher',
      does: 'Switches between authorized companies to inspect EFT batches.',
    },
    {
      anchor: 'electronic-banking.filters.erp_acc_eft_status',
      label: 'Status filter',
      does: 'Narrows EFT instructions by Generated, Transmitted, Acknowledged, Settled, or Rejected.',
    },
    {
      anchor: 'electronic-banking.list',
      label: 'EFT Instructions table',
      does: 'Shows file references, channels, file formats, payment counts, total amounts, and lifecycle actions.',
    },
    {
      anchor: 'electronic-banking.list.create',
      label: 'Generate EFT File',
      does: 'Select a bank account, channel, file format, and released payments to generate an EFT instruction.',
      permission: 'generate',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'EFT Instructions Register',
      caption: 'Generated bank transfer batches and settlement workflow actions.',
    },
  ],
  related: ['cash-management', 'voucher-type-management'],
})
