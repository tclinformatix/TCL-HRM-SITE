import { defineGuide } from '../../schema.js'

/**
 * Terms & Conditions Details — src/app/(admin)/procurement-management/terms-and-conditions/[id]/
 */
export default defineGuide({
  key: 'terms-and-conditions/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Terms & Conditions Details',
  route: '/procurement-management/terms-and-conditions/{id}',
  entry: {
    row: 'terms-and-conditions.list',
    route: '/procurement-management/terms-and-conditions',
  },
  summary:
    'Inspect the full formatted Terms & Conditions clause body, assigned suppliers, active status, and audit trail, or edit/delete the template.',
  audience: 'Procurement managers and buyers.',
  actions: [
    {
      anchor: 'terms-and-conditions/detail.header',
      label: 'Header actions',
      does: 'Edit the template clauses/supplier assignments, delete unused templates, or inspect audit history.',
    },
    {
      anchor: 'terms-and-conditions/detail.overview',
      label: 'Template specifications & clauses',
      does: 'Displays formatted HTML clauses, assigned supplier badges, active state, and timestamps.',
    },
    {
      anchor: 'terms-and-conditions/detail.edit.submit',
      label: 'Update template',
      does: 'Saves edits to title, rich-text body, active toggle, and assigned suppliers.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Terms & Conditions Detail View',
      caption: 'Sanitized rich-text terms viewer with supplier assignments and edit modal.',
    },
  ],
  related: ['terms-and-conditions', 'request-for-quotation'],
})
