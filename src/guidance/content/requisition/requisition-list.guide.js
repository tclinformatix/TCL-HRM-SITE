import { defineGuide } from '../../schema.js'

/**
 * Requisition List — src/app/(admin)/requisition-management/requisition-list/
 */
export default defineGuide({
  key: 'requisition-list',
  version: 1,
  updated: '2026-12-06',
  module: 'Requisition Management',
  title: 'Requisition List',
  route: '/requisition-management/requisition-list',
  summary:
    'Create, filter, track, and submit site material requisitions across projects, cost centers, and stores before routing them through approval and procurement.',
  audience: 'Site engineers, storekeepers, project managers, and procurement officers.',
  sections: [
    {
      title: 'Requisition lifecycle',
      body: 'Every requisition starts in **Draft** so you can add BOQ-budgeted or general line items and verify budget availability. Once submitted, it moves through the ERP signatory approval chain to **Approved**, where eligible lines can be raised for a Purchase Order or issued from stock.',
    },
  ],
  actions: [
    {
      anchor: 'requisition-list.list',
      label: 'Requisitions table',
      does: 'Lists requisitions for the active company with project, dates, creator, item count, total amount, priority, and status. Click a row to open its full details and line items.',
    },
    {
      anchor: 'requisition-list.list.create',
      label: 'Create Requisition',
      does: 'Opens the form to start a new Draft requisition for a project, cost center, and destination store.',
      permission: 'create',
    },
    {
      anchor: 'requisition-list.list.search',
      label: 'Search',
      does: 'Searches across requisition numbers, descriptions, and project codes.',
    },
    {
      anchor: 'requisition-list.filters',
      label: 'Filter bar',
      does: 'Narrows requisitions by company, project, status, priority, creator, and date range.',
    },
    {
      anchor: 'requisition-list.filters.company',
      label: 'Company filter',
      does: 'Switches the active company scope.',
    },
    {
      anchor: 'requisition-list.filters.erp_requisition_project',
      label: 'Project filter',
      does: 'Limits the list to a single project.',
    },
    {
      anchor: 'requisition-list.filters.erp_requisition_status',
      label: 'Status filter',
      does: 'Filters requisitions by lifecycle status (Draft, Submitted, Approved, Rejected, Received).',
    },
    {
      anchor: 'requisition-list.filters.erp_requisition_priority',
      label: 'Priority filter',
      does: 'Filters requisitions by urgency (Low, Medium, High, Urgent).',
    },
    {
      anchor: 'requisition-list.filters.erp_requisition_creator',
      label: 'Created By filter',
      does: 'Filters requisitions created by a specific employee.',
    },
    {
      anchor: 'requisition-list.filters.date_from',
      label: 'Date From',
      does: 'Shows requisitions created on or after this date.',
    },
    {
      anchor: 'requisition-list.filters.date_to',
      label: 'Date To',
      does: 'Shows requisitions created on or before this date.',
    },
    {
      anchor: 'requisition-list.filters.reset',
      label: 'Reset filters',
      does: 'Clears all active filters and reloads the full company list.',
    },
    {
      anchor: 'requisition-list.create.submit',
      label: 'Create Requisition',
      does: 'Saves the Draft requisition and opens its detail page so you can add line items.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'requisition-list.create.field.company',
      group: 'Create Requisition',
      label: 'Company',
      required: true,
      meaning: 'The owning company. Auto-selected when you have access to one company.',
    },
    {
      anchor: 'requisition-list.create.field.project',
      group: 'Create Requisition',
      label: 'Project',
      required: true,
      meaning: 'The project requesting materials. Selecting a project loads its cost centers and stores.',
    },
    {
      anchor: 'requisition-list.create.field.cost_center',
      group: 'Create Requisition',
      label: 'Cost Center',
      required: true,
      meaning: 'The cost center charged for this requisition.',
    },
    {
      anchor: 'requisition-list.create.field.from_store',
      group: 'Create Requisition',
      label: 'From Store',
      meaning: 'Optional source store for internal stock transfer; leave empty for vendor purchase.',
    },
    {
      anchor: 'requisition-list.create.field.to_store',
      group: 'Create Requisition',
      label: 'To Store',
      required: true,
      meaning: 'Destination store receiving the requisitioned materials.',
    },
    {
      anchor: 'requisition-list.create.field.priority',
      group: 'Create Requisition',
      label: 'Priority',
      required: true,
      meaning: 'Urgency level guiding approval and procurement turnaround.',
    },
    {
      anchor: 'requisition-list.create.field.requested_by',
      group: 'Create Requisition',
      label: 'Requested By',
      required: true,
      meaning: 'Employee on whose behalf the materials are requested.',
    },
    {
      anchor: 'requisition-list.create.field.required_by_date',
      group: 'Create Requisition',
      label: 'Required By Date',
      meaning: 'Target date when materials are needed on site.',
    },
    {
      anchor: 'requisition-list.create.field.expected_delivery_date',
      group: 'Create Requisition',
      label: 'Expected Delivery Date',
      meaning: 'Estimated delivery date (must be on or after Required By Date).',
    },
    {
      anchor: 'requisition-list.create.field.description',
      group: 'Create Requisition',
      label: 'Description',
      meaning: 'Optional summary of the work package or purpose.',
    },
  ],
  flows: [
    {
      id: 'create-requisition',
      title: 'Create a material requisition',
      steps: [
        {
          anchor: 'requisition-list.list.create',
          title: 'Open the create modal',
          text: 'Click **Create Requisition**.',
          next: 'click',
        },
        {
          anchor: 'requisition-list.create.field.project',
          title: 'Choose project and cost center',
          text: 'Pick the project, then choose its cost center and destination store.',
        },
        {
          anchor: 'requisition-list.create.field.requested_by',
          title: 'Set requester and priority',
          text: 'Pick the requesting employee, priority, and target dates.',
        },
        {
          anchor: 'requisition-list.create.submit',
          title: 'Create draft',
          text: 'Click **Create Requisition** to open the details page and add line items.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Requisition List',
      caption: 'All requisitions for the active company.',
    },
  ],
  related: ['requisition-list/detail', 'approved-requisitions', 'requisition-reports'],
})
