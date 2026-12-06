import { defineGuide } from '../../schema.js'

/**
 * Comparative Statement Details — src/app/(admin)/procurement-management/comparative-statement/[id]/
 */
export default defineGuide({
  key: 'comparative-statement/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Comparative Statement Details',
  route: '/procurement-management/comparative-statement/{id}',
  entry: {
    row: 'comparative-statement.list',
    route: '/procurement-management/comparative-statement',
  },
  summary:
    'Evaluate supplier pricing side-by-side in the comparison matrix, award individual lines or an entire bid to a vendor, submit through ERP Signatory Approval, export PDF reports, and inspect generated Purchase Orders.',
  audience: 'Procurement committees, finance approvers, and buyers.',
  actions: [
    {
      anchor: 'comparative-statement/detail.header',
      label: 'Workflow, Signatory, PDF & Re-Draft actions',
      does: 'Submit Draft CS for approval, process ERP Signatory Approvals, Re-Draft rejected statements back to Draft, Cancel, Export PDF, or inspect audit history.',
    },
    {
      anchor: 'comparative-statement/detail.overview',
      label: 'CS overview & linked POs',
      does: 'Links to the source RFQ and Requisition, inspects generated Purchase Orders, and shows recommendation/rejection notes.',
    },
    {
      anchor: 'comparative-statement/detail.grid',
      label: 'Comparison Grid & Awards',
      does: 'Compare per-item unit price, VAT, AIT, discount, and line total across suppliers; lowest bids are highlighted so you can award per line or Award All Items while Draft.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Comparative Statement Evaluation Matrix',
      caption: 'Award summary cards, supplier comparison totals, and per-line vendor award matrix.',
    },
  ],
  related: [
    'comparative-statement',
    'supplier-quotation/detail',
    'request-for-quotation/detail',
  ],
})
