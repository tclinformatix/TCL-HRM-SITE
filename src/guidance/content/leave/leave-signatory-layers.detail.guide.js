import { defineGuide } from '../../schema.js'

/**
 * Signatory Layer Details — src/app/(admin)/leave-management/signatory-layers/[id]/
 */
export default defineGuide({
  key: 'leave-signatory-layers/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Leave Management',
  title: 'Signatory Layer Details',
  route: '/leave-management/signatory-layers/{layer}',
  entry: {
    row: 'leave-signatory-layers.list',
    route: '/leave-management/signatory-layers',
  },
  summary:
    'Inspect one approval layer’s leave policy, location, department scope, assigned signatory employees, audit history, and edit or delete controls.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'How assigned signatories act',
      body: 'Any active employee listed under **Assigned Signatories** can approve or reject requests reaching this layer. Once one signatory acts for the layer, the request advances to the next layer automatically.',
    },
    {
      title: 'Department scoping',
      body: 'If **Signatory Department** is unassigned, this layer handles every department at that location for the leave policy unless a department-specific layer overrides it.',
    },
  ],
  actions: [
    {
      anchor: 'leave-signatory-layers/detail.header',
      label: 'Header',
      does: 'Shows layer number, leave policy, location subtitle, and **Edit**, **Delete**, and **History** controls.',
    },
    {
      anchor: 'leave-signatory-layers/detail.stats',
      label: 'Summary KPI strip',
      does: 'Shows the leave policy, layer level, location, and count of assigned signatories.',
    },
    {
      anchor: 'leave-signatory-layers/detail.overview',
      label: 'Configuration Overview',
      does: 'Displays the leave policy, layer badge, working location, and optional department scope.',
    },
    {
      anchor: 'leave-signatory-layers/detail.audit',
      label: 'Workflow Audit & Timestamps',
      does: 'Displays total signatory count, creation timestamp, and last update timestamp.',
    },
    {
      anchor: 'leave-signatory-layers/detail.signatories',
      label: 'Assigned Signatories',
      does: 'Searchable table listing each signatory’s name, designation, department, and working location.',
    },
    {
      anchor: 'leave-signatory-layers/detail.edit.submit',
      label: 'Update Layer',
      does: 'Saves updated department scoping or assigned signatories.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'leave-signatory-layers/detail.edit.field.signatory_department',
      group: 'Edit Signatory Layer',
      label: 'Signatory Department (Optional)',
      meaning: 'Restricts this layer to a specific department, or leaves it blank for all departments at the location.',
    },
    {
      anchor: 'leave-signatory-layers/detail.edit.field.signatories',
      group: 'Edit Signatory Layer',
      label: 'Assigned Signatories',
      required: true,
      meaning: 'One or more active employees authorized to sign off requests at this layer.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Signatory Layer Details',
      caption: 'Scope, metadata, and assigned employees for a single approval layer.',
    },
  ],
  mask: ['leave-signatory-layers/detail.signatories'],
  related: ['leave-signatory-layers', 'leave-policy'],
})
