import { defineGuide } from '../../schema.js'

/**
 * Comparative Statement — src/app/(admin)/procurement-management/comparative-statement/
 */
export default defineGuide({
  key: 'comparative-statement',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Comparative Statement (CS)',
  route: '/procurement-management/comparative-statement',
  summary:
    'Create side-by-side bid comparison statements across submitted supplier quotations, monitor award counts, and route winning vendor awards for ERP signatory approval.',
  audience: 'Procurement committees, buyers, finance reviewers, and approvers.',
  actions: [
    {
      anchor: 'comparative-statement.filters',
      label: 'Filter comparative statements',
      does: 'Filter statements by company, RFQ, approval status, and date range.',
    },
    {
      anchor: 'comparative-statement.list',
      label: 'Comparative Statements table',
      does: 'Lists CS number, linked RFQ, compared quotation count, awarded vs unawarded line counts, and approval status.',
    },
    {
      anchor: 'comparative-statement.list.create',
      label: 'Create Comparative Statement',
      does: 'Select a company and RFQ, choose at least one submitted supplier quotation to compare, and attach recommendation notes.',
      permission: 'create',
    },
    {
      anchor: 'comparative-statement.create.submit',
      label: 'Create Statement',
      does: 'Generates the Draft Comparative Statement comparison matrix and opens its detail workspace.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Comparative Statement Register',
      caption: 'Side-by-side quotation comparison queue across Draft, Pending Approval, and Approved states.',
    },
  ],
  related: [
    'comparative-statement/detail',
    'supplier-quotation',
    'request-for-quotation',
  ],
})
