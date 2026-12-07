import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'cheque-management',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Cheque & PDC Management',
  route: '/accounting/cheque-management',
  summary:
    'Issue and receive cheques, track post-dated cheque (PDC) maturity and posting, manage cheque books and leaves, group received cheques into deposit slips, and calibrate print templates.',
  audience: 'Treasury clerks, accounts payable/receivable teams, and finance managers.',
  actions: [
    {
      anchor: 'cheque-management.tabs',
      label: 'Cheque & PDC workspace tabs',
      does: 'Navigate between Cheques & PDC Register, Cheque Books, Deposit Slips, and Print Templates.',
    },
    {
      anchor: 'cheque-management.filters',
      label: 'Cheque & PDC filters',
      does: 'Filter by company, direction, lifecycle status, bank account, and PDC maturity window.',
    },
    {
      anchor: 'cheque-management.filters.company',
      label: 'Company selector',
      does: 'Loads company bank accounts, cheque books, GL accounts, journals, and cost dimensions.',
    },
    {
      anchor: 'cheque-management.list',
      label: 'Cheques, Books & Deposit Slips list',
      does: 'Execute lifecycle transitions (issue, present, stop, post PDC, deposit, clear, bounce, cancel) and print or reprint cheques.',
    },
    {
      anchor: 'cheque-management.create',
      label: 'Issue or receive cheque',
      does: 'Create draft issued cheques from unused leaves or record received cheques.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'cheques',
      title: 'Cheques & PDC Register',
      caption: 'Full issued/received cheque lifecycle, PDC posting, and MICR PDF printing.',
    },
    {
      id: 'templates',
      title: 'Cheque Print Layout Calibration',
      caption: 'Interactive millimeter-accurate field canvas with live drag-and-drop alignment.',
    },
  ],
  related: ['bank-management', 'bank-reconciliation', 'electronic-banking'],
})
