import { defineGuide } from '../../schema.js'

/**
 * Vendor Adjustment Details — src/app/(admin)/procurement-management/vendor-adjustment/[adjustmentId]/
 */
export default defineGuide({
  key: 'vendor-adjustment/detail',
  version: 1,
  updated: '2026-12-07',
  module: 'Procurement Management',
  title: 'Vendor Adjustment Details',
  route: '/procurement-management/vendor-adjustment/{adjustmentId}',
  entry: {
    row: 'vendor-adjustment.list',
    route: '/procurement-management/vendor-adjustment',
  },
  summary:
    'Review advance-to-bill allocations, AP settled vs AIT released splits, complete Signatory or maker-checker approvals, post approved adjustments to the general ledger, or reverse posted entries.',
  audience: 'Accounts payable accountants and finance controllers.',
  actions: [
    {
      anchor: 'vendor-adjustment/detail.header',
      label: 'Approval, Post, Cancel & Reverse actions',
      does: 'Edit Draft allocations, submit/approve via ERP Signatory (or maker-checker fallback), Post approved entries to the GL, Cancel drafts/submissions, or Reverse posted entries.',
    },
    {
      anchor: 'vendor-adjustment/detail.stats',
      label: 'Adjustment impact tiles',
      does: 'Displays total credit applied, AP settled on bills, bill AIT released to avoid double withholding, and adjustment date.',
    },
    {
      anchor: 'vendor-adjustment/detail.overview',
      label: 'Adjustment overview & voucher',
      does: 'Shows supplier, date, total credit used, deep link to the posted accounting voucher, settled totals, and narration.',
    },
    {
      anchor: 'vendor-adjustment/detail.lines',
      label: 'Allocated credits & bills table',
      does: 'Maps each advance or AP credit row to its target posted Vendor Bill with Used, AIT Released, and AP Settled figures.',
    },
    {
      anchor: 'vendor-adjustment/detail.history',
      label: 'Status transition timeline',
      does: 'Chronological audit of workflow status changes and action notes.',
    },
    {
      anchor: 'vendor-adjustment/detail.edit.submit',
      label: 'Save changes',
      does: 'Updates credit/bill allocation lines and narration while the adjustment remains Draft.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Vendor Adjustment Workspace',
      caption: 'Maker-checker / Signatory workflow, GL posting, and credit-to-bill split breakdown.',
    },
  ],
  related: [
    'vendor-adjustment',
    'vendor-bill/detail',
  ],
})
