import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'budget-management/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Budget Details, Versions & Analysis',
  route: '/project-management/budget-management/budget-items/{budgetHeaderId}',
  entry: {
    row: 'budget-management.list',
    route: '/project-management/budget-management',
  },
  summary:
    'Manage versioned budget lines grouped by item type and category, track BOQ remaining cost vs VAT totals, run visual version trend analysis, record manual consumption, and execute ERP signatory approvals and revisions.',
  audience: 'Project managers, quantity surveyors, cost controllers, and ERP signatories.',
  actions: [
    {
      anchor: 'budget-management/detail.header',
      label: 'Budget workflow & approvals header',
      does: 'Provides Edit, Submit for Approval, Resubmit, Revise Budget (for approved budgets), ERP Signatory approval modal, Delete, Audit History, and Budget Receipt PDF.',
    },
    {
      anchor: 'budget-management/detail.edit.submit',
      label: 'Update Budgeting Header',
      does: 'Saves title and VAT (%) edits on the budgeting header.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Budgeting Workspace',
      caption: 'Header metadata, collapsible Version History & ApexCharts Trend Analysis, BOQ Cost Summary, and grouped Budget Items with consumption and bulk upload.',
    },
  ],
  related: ['budget-management', 'budget-items', 'boq-management/detail', 'project-signatory'],
})
