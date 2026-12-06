import { defineGuide } from '../../schema.js'

/**
 * Approved Requisitions — src/app/(admin)/requisition-management/approved-requisitions/
 */
export default defineGuide({
  key: 'approved-requisitions',
  version: 1,
  updated: '2026-12-06',
  module: 'Requisition Management',
  title: 'Approved Requisitions',
  route: '/requisition-management/approved-requisitions',
  summary:
    'Review all approved requisitions ready for procurement, filter by approval window and PO status, and raise entire requisitions or selected line items for Purchase Orders.',
  audience: 'Procurement officers, buyers, and project managers.',
  sections: [
    {
      title: 'Raising for Purchase Order',
      body: 'Use the **Raise for PO** row action on any eligible approved requisition to select all or specific line items and hand them off to **Raised Requisitions for Purchase**.',
    },
  ],
  actions: [
    {
      anchor: 'approved-requisitions.list',
      label: 'Approved Requisitions table',
      does: 'Lists approved requisitions with project, approval timing, total amount, priority, and PO readiness.',
    },
    {
      anchor: 'approved-requisitions.list.search',
      label: 'Search',
      does: 'Searches approved requisitions by requisition number, description, or project code.',
    },
    {
      anchor: 'approved-requisitions.filters',
      label: 'Filter bar',
      does: 'Filters approved requisitions by company, project, priority, PO status, and approval date window.',
    },
    {
      anchor: 'approved-requisitions.filters.company',
      label: 'Company filter',
      does: 'Switches the active company.',
    },
    {
      anchor: 'approved-requisitions.filters.erp_requisition_project',
      label: 'Project filter',
      does: 'Limits results to a single project.',
    },
    {
      anchor: 'approved-requisitions.filters.erp_requisition_priority',
      label: 'Priority filter',
      does: 'Filters by urgency level.',
    },
    {
      anchor: 'approved-requisitions.filters.erp_raised_for_po',
      label: 'PO Status filter',
      does: 'Shows only requisitions already raised for PO or still pending PO.',
    },
    {
      anchor: 'approved-requisitions.filters.reset',
      label: 'Reset filters',
      does: 'Clears all active filter criteria.',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Approved Requisitions',
      caption: 'Approved requisitions ready to be raised for Purchase Orders.',
    },
  ],
  related: ['requisition-list', 'requisition-reports'],
})
