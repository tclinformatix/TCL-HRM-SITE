import { defineGuide } from '../../schema.js'

/**
 * My Working Location Transfer Requests — src/app/(admin)/employees/working-location-transfer-requests/
 */
export default defineGuide({
  key: 'employee-working-location-transfer-request',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'My Working Location Transfer Requests',
  route: '/employees/working-location-transfer-requests',
  summary: 'Ask to move your own working location. You write the request, submit it for approval, and follow it here. Once approved, your working location changes on the transfer date.',
  audience: 'All employees.',
  sections: [
    {
      title: 'How a request moves',
      body: 'A new request starts as **Draft**. Open it and click **Submit** to send it for approval; it becomes **Pending**. It ends as **Approved** or **Rejected**. While it is still a Draft you can edit it or **Cancel** it; after you submit, only the approvers’ decision (or HR) changes it. You can have only one Draft or Pending transfer at a time.',
    },
    {
      title: 'When the move happens',
      body: 'After approval, your working location changes automatically on the **Transfer Date**. The detail page shows **Transfer Applied** once it has happened.',
    },
    {
      title: 'HR filing for someone else',
      body: 'HR files a transfer on an employee’s behalf under **Working Location Transfer Management**.',
    },
  ],
  actions: [
    {
      anchor: 'employee-working-location-transfer-request.filter.status',
      label: 'Status filter',
      does: 'Shows only requests with the chosen status: Draft, Pending, Approved, Rejected or Cancelled.',
    },
    {
      anchor: 'employee-working-location-transfer-request.filters.create',
      label: 'New Transfer Request',
      does: 'Opens the form to ask for a move.',
      permission: 'create',
    },
    {
      anchor: 'employee-working-location-transfer-request.filters.reset',
      label: 'Reset',
      does: 'Clears the filter. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-working-location-transfer-request.list',
      label: 'Requests list',
      does: 'One row per request. Click a row to open it and submit, edit or cancel.',
    },
    {
      anchor: 'employee-working-location-transfer-request.list.pagination',
      label: 'Pages',
      does: 'Moves between pages and changes how many rows each page shows.',
    },
    {
      anchor: 'employee-working-location-transfer-request.create.submit',
      label: 'Create Request (in the form)',
      does: 'Saves the request as a **Draft**. You still have to submit it.',
      permission: 'create',
    },
    {
      anchor: 'employee-working-location-transfer-request.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'employee-working-location-transfer-request.create.field.target_company',
      group: 'New Transfer Request',
      label: 'Target Company',
      required: true,
      meaning: 'The company you are moving within. Only shown if you belong to more than one.',
    },
    {
      anchor: 'employee-working-location-transfer-request.create.field.destination_working_location',
      group: 'New Transfer Request',
      label: 'Destination Working Location',
      required: true,
      meaning: 'The location you want to work from. Only that company’s locations are listed.',
    },
    {
      anchor: 'employee-working-location-transfer-request.create.field.transfer_date',
      group: 'New Transfer Request',
      label: 'Transfer Date',
      required: true,
      meaning: 'The day the move takes effect.',
      rules: 'Today or later.',
    },
    {
      anchor: 'employee-working-location-transfer-request.create.field.transfer_reason_justification',
      group: 'New Transfer Request',
      label: 'Transfer Reason & Justification',
      required: true,
      meaning: 'Why you want to move. The approvers read this.',
    },
  ],
  flows: [
    {
      id: 'request-transfer',
      title: 'Ask for a transfer',
      steps: [
        {
          anchor: 'employee-working-location-transfer-request.filters.create',
          title: 'Open the form',
          text: 'Click **New Transfer Request**.',
          next: 'click',
        },
        {
          anchor: 'employee-working-location-transfer-request.create.field.destination_working_location',
          title: 'Choose the destination',
          text: 'Pick the location you want to move to.',
        },
        {
          anchor: 'employee-working-location-transfer-request.create.field.transfer_date',
          title: 'Pick the date',
          text: 'Choose the day the move should happen.',
        },
        {
          anchor: 'employee-working-location-transfer-request.create.field.transfer_reason_justification',
          title: 'Explain why',
          text: 'Write the reason for the move.',
          fill: 'Closer to home and the team I support.',
        },
        {
          anchor: 'employee-working-location-transfer-request.create.submit',
          title: 'Save the draft',
          text: 'Click **Create Request**.',
          result: 'The request is saved as a Draft. Open it and click **Submit** to send it for approval.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'My Working Location Transfer Requests',
      caption: 'Your requests and where each one stands.',
    },
    {
      id: 'create',
      title: 'New Transfer Request',
      open: ['employee-working-location-transfer-request.filters.create'],
    },
  ],
  mask: ['employee-working-location-transfer-request.list'],
  faqs: [
    {
      q: 'I created a request but nothing is happening.',
      a: 'It is a Draft. Open it and click **Submit** to send it for approval.',
    },
    {
      q: 'Can I change a request after submitting it?',
      a: 'No. Once submitted, it is with the approvers. Ask HR, who can cancel a Pending transfer under **Working Location Transfer Management**.',
    },
  ],
  related: [
    'employee-working-location-transfer-request/detail',
    'employee-working-location-transfer-management',
  ],
})
