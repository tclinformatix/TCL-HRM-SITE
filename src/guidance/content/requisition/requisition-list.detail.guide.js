import { defineGuide } from '../../schema.js'

/**
 * Requisition Details — src/app/(admin)/requisition-management/requisition-details/[id]/
 */
export default defineGuide({
  key: 'requisition-list/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'Requisition Management',
  title: 'Requisition Details',
  route: '/requisition-management/requisition-details/{requisition}',
  entry: {
    row: 'requisition-list.list',
    route: '/requisition-management/requisition-list',
  },
  summary:
    'Inspect and manage a single requisition: edit header details, add BOQ-budgeted or general line items, submit for ERP signatory approval, adjust quantities, raise POs, and trace downstream fulfilment.',
  audience: 'Site engineers, approvers, storekeepers, and procurement officers.',
  sections: [
    {
      title: 'Line items, approvals, and downstream trails',
      body: 'In **Draft**, add budgeted BOQ items or general inventory items and refresh budget snapshots before submitting. Once **Submitted**, assigned signatories can approve, reject, or adjust quantities downward. After approval, downstream **Purchase Orders**, **Material Issues**, and **Stock Transfers** appear automatically below the line items.',
    },
  ],
  actions: [
    {
      anchor: 'requisition-list/detail.header',
      label: 'Requisition header & actions',
      does: 'Displays the requisition number, status badge, and workflow actions (**Submit**, **Reopen**, **Export PDF/Excel**, **Edit**, **Delete**, **Audit History**).',
    },
    {
      anchor: 'requisition-list/detail.overview',
      label: 'Overview & signatory bar',
      does: 'Shows project, cost center, From/To stores, dates, creator/approver stamps, totals, and the ERP Signatory approval control.',
    },
    {
      anchor: 'requisition-list/detail.items',
      label: 'Line Items section',
      does: 'Add, edit, or remove requisition line items, inspect item requisition history, add approved lines to today’s Daily Site Summary, or raise selected lines for a Purchase Order.',
    },
    {
      anchor: 'requisition-list/detail.trails',
      label: 'Procurement & fulfilment trails',
      does: 'Shows linked Purchase Orders, Material Issues, and Stock Transfers fulfilling this requisition.',
    },
    {
      anchor: 'requisition-list/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the requisition header priority, cost center, stores, dates, description, and remarks.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'requisition-list/detail.edit.field.priority',
      group: 'Edit Requisition',
      label: 'Priority',
      required: true,
      meaning: 'Updates the urgency level of the requisition.',
    },
    {
      anchor: 'requisition-list/detail.edit.field.cost_center',
      group: 'Edit Requisition',
      label: 'Cost Center',
      required: true,
      meaning: 'Updates the project cost center assigned to this requisition.',
    },
    {
      anchor: 'requisition-list/detail.edit.field.from_store',
      group: 'Edit Requisition',
      label: 'From Store',
      meaning: 'Source warehouse for internal transfers (optional).',
    },
    {
      anchor: 'requisition-list/detail.edit.field.to_store',
      group: 'Edit Requisition',
      label: 'To Store',
      required: true,
      meaning: 'Destination warehouse receiving the items.',
    },
    {
      anchor: 'requisition-list/detail.edit.field.required_by_date',
      group: 'Edit Requisition',
      label: 'Required By',
      meaning: 'Updated site target date.',
    },
    {
      anchor: 'requisition-list/detail.edit.field.expected_delivery_date',
      group: 'Edit Requisition',
      label: 'Expected Delivery',
      meaning: 'Updated expected delivery date.',
    },
    {
      anchor: 'requisition-list/detail.edit.field.description',
      group: 'Edit Requisition',
      label: 'Description',
      meaning: 'Updated requisition description.',
    },
    {
      anchor: 'requisition-list/detail.edit.field.remarks',
      group: 'Edit Requisition',
      label: 'Remarks',
      meaning: 'Additional notes for approvers or buyers.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Requisition Details',
      caption: 'Requisition header, line items, signatory workflow, and fulfilment trails.',
    },
  ],
  related: ['requisition-list', 'approved-requisitions'],
})
