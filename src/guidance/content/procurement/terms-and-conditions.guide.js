import { defineGuide } from '../../schema.js'

/**
 * Terms & Conditions — src/app/(admin)/procurement-management/terms-and-conditions/
 */
export default defineGuide({
  key: 'terms-and-conditions',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Terms & Conditions',
  route: '/procurement-management/terms-and-conditions',
  summary:
    'Create and maintain reusable commercial Terms & Conditions templates that can be attached to Purchase Orders and PO-sourced RFQs or scoped to specific suppliers.',
  audience: 'Procurement managers, legal/commercial officers, and buyers.',
  actions: [
    {
      anchor: 'terms-and-conditions.filters',
      label: 'Filter templates',
      does: 'Filter templates by company and Active/Inactive status.',
    },
    {
      anchor: 'terms-and-conditions.list',
      label: 'Templates table',
      does: 'Lists template titles, supplier counts, rich-text previews, active state, and audit history. Click a row to view full terms.',
    },
    {
      anchor: 'terms-and-conditions.list.create',
      label: 'Create Terms & Conditions',
      does: 'Opens the rich-text editor modal to define a new template and optionally assign it to suppliers.',
      permission: 'create',
    },
    {
      anchor: 'terms-and-conditions.create.submit',
      label: 'Save template',
      does: 'Validates the title and rich-text clauses and saves the template for the selected company.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Terms & Conditions Templates',
      caption: 'Filterable list of reusable procurement terms and supplier assignments.',
    },
  ],
  related: ['terms-and-conditions/detail', 'request-for-quotation', 'procurement-accounting-config'],
})
