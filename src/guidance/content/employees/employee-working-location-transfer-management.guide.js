import { defineGuide } from '../../schema.js'

/**
 * Working Location Transfer Management — src/app/(admin)/employees/employee-working-location-transfer-management/
 */
export default defineGuide({
  key: 'employee-working-location-transfer-management',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Working Location Transfer Management',
  route: '/employees/employee-working-location-transfer-management',
  summary: 'Every working-location transfer in the company. HR files a transfer for any employee, follows its approval and sees which have taken effect.',
  audience: 'HR administrators.',
  sections: [
    {
      title: 'How a transfer moves',
      body: 'A new transfer starts as **Draft**. Open it and **Submit** it for approval; it becomes **Pending** and ends as **Approved**, **Rejected** or **Cancelled**.',
    },
    {
      title: 'When the move happens',
      body: 'After approval the employee’s working location changes on the **Transfer Date**: at 1:00 am that day, or straight away if the date is today or past. If the employee has been moved again since, undoing an approved transfer leaves them where they are.',
    },
    {
      title: 'Employees’ own requests',
      body: 'Employees ask for their own transfer under **My Working Location Transfer Requests**. Those appear here too.'
    },
    {
      title: 'Who approves',
      body: 'The approvers are the employee’s line managers, taken from their reporting lines in **Employee Hierarchy**, and the heads of their department. An employee can have only one Draft or Pending transfer at a time.',
    },
  ],
  actions: [
    {
      anchor: 'employee-working-location-transfer-management.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose transfers are listed. Until one is chosen, nothing is listed.',
    },
    {
      anchor: 'employee-working-location-transfer-management.filter.employee',
      label: 'Employee filter',
      does: 'Shows only the chosen employee’s transfers.',
    },
    {
      anchor: 'employee-working-location-transfer-management.filter.current_location',
      label: 'Current Location filter',
      does: 'Shows only transfers moving people out of the chosen location.',
    },
    {
      anchor: 'employee-working-location-transfer-management.filter.transferred_location',
      label: 'Transferred Location filter',
      does: 'Shows only transfers moving people into the chosen location.',
    },
    {
      anchor: 'employee-working-location-transfer-management.filter.status',
      label: 'Status filter',
      does: 'Shows only transfers with the chosen status.',
    },
    {
      anchor: 'employee-working-location-transfer-management.filters.create',
      label: 'New Transfer Request',
      does: 'Opens the form to file a transfer for an employee.',
      permission: 'create',
    },
    {
      anchor: 'employee-working-location-transfer-management.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-working-location-transfer-management.list.search',
      label: 'Search',
      does: 'Finds transfers by employee name or ID as you type.',
    },
    {
      anchor: 'employee-working-location-transfer-management.list',
      label: 'Transfer records',
      does: 'One row per transfer. Click a row to open it.',
    },
    {
      anchor: 'employee-working-location-transfer-management.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'employee-working-location-transfer-management.create.submit',
      label: 'Create Transfer Request (in the form)',
      does: 'Saves the transfer as a **Draft**. It still has to be submitted.',
      permission: 'create',
    },
    {
      anchor: 'employee-working-location-transfer-management.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'employee-working-location-transfer-management.create.field.target_employee',
      group: 'New Transfer Request',
      label: 'Target Employee',
      required: true,
      meaning: 'The person being moved. The form shows their current location.',
    },
    {
      anchor: 'employee-working-location-transfer-management.create.field.destination_working_location',
      group: 'New Transfer Request',
      label: 'Destination Working Location',
      required: true,
      meaning: 'The location they will move to.',
    },
    {
      anchor: 'employee-working-location-transfer-management.create.field.transfer_date',
      group: 'New Transfer Request',
      label: 'Transfer Date',
      required: true,
      meaning: 'The day the move takes effect.',
    },
    {
      anchor: 'employee-working-location-transfer-management.create.field.transfer_reason_justification',
      group: 'New Transfer Request',
      label: 'Transfer Reason & Justification',
      required: true,
      meaning: 'Why the move is needed. The approvers read this.',
    },
  ],
  flows: [
    {
      id: 'file-transfer',
      title: 'File a transfer for an employee',
      steps: [
        {
          anchor: 'employee-working-location-transfer-management.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company.',
        },
        {
          anchor: 'employee-working-location-transfer-management.filters.create',
          title: 'Open the form',
          text: 'Click **New Transfer Request**.',
          next: 'click',
        },
        {
          anchor: 'employee-working-location-transfer-management.create.field.target_employee',
          title: 'Choose the employee',
          text: 'Search for the person in **Target Employee**.',
        },
        {
          anchor: 'employee-working-location-transfer-management.create.field.destination_working_location',
          title: 'Choose the destination',
          text: 'Pick the **Destination Working Location**.',
        },
        {
          anchor: 'employee-working-location-transfer-management.create.field.transfer_date',
          title: 'Pick the date',
          text: 'Choose the **Transfer Date**.',
        },
        {
          anchor: 'employee-working-location-transfer-management.create.field.transfer_reason_justification',
          title: 'Explain why',
          text: 'Write the reason for the move.',
          fill: 'Branch opening needs an experienced accountant.',
        },
        {
          anchor: 'employee-working-location-transfer-management.create.submit',
          title: 'Save the draft',
          text: 'Click **Create Transfer Request**.',
          result: 'The transfer is saved as a Draft. Open it and **Submit** it for approval.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Working Location Transfer Management',
      caption: 'Choose a company to see its transfers.',
    },
    {
      id: 'create',
      title: 'New Transfer Request',
      open: ['employee-working-location-transfer-management.filters.create'],
    },
  ],
  mask: [
    'employee-working-location-transfer-management.list',
    'employee-working-location-transfer-management.create.field.target_employee',
  ],
  faqs: [
    {
      q: 'The transfer is approved but the employee has not moved.',
      a: 'The move happens on the **Transfer Date**. Check **Transfer Applied** on the transfer’s page.',
    },
    {
      q: 'Where do employees ask for their own transfer?',
      a: 'Under **My Working Location Transfer Requests**.',
    },
  ],
  related: [
    'employee-working-location-transfer-management/detail',
    'employee-working-location-transfer-request',
    'employee/detail',
  ],
})
