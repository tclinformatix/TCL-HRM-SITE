import { defineGuide } from '../../schema.js'

/**
 * My Regularization Request — src/app/(admin)/attendance/my-regularization-request/
 */
export default defineGuide({
  key: 'attendance-regularization-request',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'My Regularization Request',
  route: '/attendance/my-regularization-request',
  summary: 'A regularization request asks for a day on your own attendance record to be corrected, for example a forgotten punch or a day worked away from the office. You give the status and times you should have, and why. Once approved, the record changes and is protected from recalculation.',
  audience: 'All employees.',
  sections: [
    {
      title: 'Before you start',
      body: 'The day must already have an attendance record, so you can only request after the day has been recorded, never for a future date. Look at the day on **Attendance Records** first, and have your reason ready.',
    },
    {
      title: 'The steps',
      body: 'A new request is saved as a **Draft**. Open it and **Submit** it; it then goes to its approvers and shows **Pending**. A draft can still be edited or deleted; a pending one cannot.',
    },
    {
      title: 'What cannot be requested',
      body: 'A day that is locked cannot be changed. A day that already has a request in progress or approved cannot be requested again. If a request was **Rejected**, you can request the day again.',
    },
  ],
  actions: [
    {
      anchor: 'attendance-regularization-request.filter.company',
      label: 'Company filter',
      does: 'Filters your regularization requests by company and pre-fills the company when opening New Request.',
    },
    {
      anchor: 'attendance-regularization-request.filter.requested-status',
      label: 'Requested Status filter',
      does: 'Shows only requests asking for the chosen status.',
    },
    {
      anchor: 'attendance-regularization-request.filter.status',
      label: 'Status filter',
      does: 'Shows only requests that are Draft, Pending, Approved or Rejected.',
    },
    {
      anchor: 'attendance-regularization-request.filter.start_date',
      label: 'Start Date',
      does: 'Shows requests for days on or after this date.',
    },
    {
      anchor: 'attendance-regularization-request.filter.end_date',
      label: 'End Date',
      does: 'Shows requests for days on or before this date.',
    },
    {
      anchor: 'attendance-regularization-request.filters.create',
      label: 'New Request',
      does: 'Opens the form to ask for a correction to one day.',
      permission: 'create',
    },
    {
      anchor: 'attendance-regularization-request.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'attendance-regularization-request.list',
      label: 'Requests list',
      does: 'One row per request with the current and the requested attendance and its status. Click a row to open it. A draft row can also be deleted.',
    },
    {
      anchor: 'attendance-regularization-request.create.submit',
      label: 'Submit Request',
      does: 'Saves the request as a draft. It is not sent to approvers until you submit it from its page.',
      permission: 'create',
    },
    {
      anchor: 'attendance-regularization-request.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'attendance-regularization-request.create.field.date',
      group: 'New Regularization Request',
      label: 'Date',
      required: true,
      meaning: 'The day to correct. Your attendance for that day is fetched and shown so you can compare.',
      rules: 'Cannot be a future date. If no record exists for the day, or it is locked, you will see why instead of the form.',
    },
    {
      anchor: 'attendance-regularization-request.create.field.requested_status',
      group: 'New Regularization Request',
      label: 'Requested Status',
      required: true,
      meaning: 'The status the day should have (for example Present or Late). It starts blank so you choose the target status intentionally.',
    },
    {
      anchor: 'attendance-regularization-request.create.field.leave_type',
      group: 'New Regularization Request',
      label: 'Leave Type',
      required: true,
      meaning: 'The leave policy the day should be charged to when a leave status is selected; check-in and check-out times are hidden in that case.',
    },
    {
      anchor: 'attendance-regularization-request.create.field.check_in_time',
      group: 'New Regularization Request',
      label: 'Requested Check-in Time',
      meaning: 'When you arrived. Filled from the current record. At least one of the two times is needed unless the status is On Leave.',
      example: '09:00',
    },
    {
      anchor: 'attendance-regularization-request.create.field.check_out_time',
      group: 'New Regularization Request',
      label: 'Requested Check-out Time',
      meaning: 'When you left.',
      rules: 'Must be after the check-in time.',
      example: '18:00',
    },
    {
      anchor: 'attendance-regularization-request.create.field.reason',
      group: 'New Regularization Request',
      label: 'Reason',
      required: true,
      meaning: 'Why the record is wrong. Approvers read this to decide.',
      example: 'Biometric device was down; I arrived at 9:00.',
    },
  ],
  flows: [
    {
      id: 'request-correction',
      title: 'Ask for a correction',
      steps: [
        {
          anchor: 'attendance-regularization-request.filters.create',
          title: 'Open the form',
          text: 'Click **New Request** to start a new correction request.',
          next: 'click',
        },
        {
          anchor: 'attendance-regularization-request.create.field.date',
          title: 'Pick the day',
          text: 'Choose the **Date**. Your attendance for the day appears.',
        },
        {
          anchor: 'attendance-regularization-request.create.field.requested_status',
          title: 'Say what it should be',
          text: 'Set the **Requested Status** and the check-in and check-out times.',
        },
        {
          anchor: 'attendance-regularization-request.create.field.reason',
          title: 'Explain',
          text: 'Write the **Reason**.',
          fill: 'Biometric device was down.',
        },
        {
          anchor: 'attendance-regularization-request.create.submit',
          title: 'Save the draft',
          text: 'Click **Submit Request**, then open the request and submit it to your approvers.',
          result: 'The request is listed as a Draft until you submit it.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'The My Regularization Request page',
      caption: 'Your requests and where each one stands.',
    },
    {
      id: 'create',
      title: 'New Regularization Request',
      open: ['attendance-regularization-request.filters.create'],
    },
  ],
  mask: [
    'attendance-regularization-request.list',
  ],
  faqs: [
    {
      q: 'Why does it say no attendance record was found?',
      a: 'The day has not been recorded yet, or it is a future date. Choose a past day that appears on **Attendance Records**.',
    },
    {
      q: 'Why can’t I request this day?',
      a: 'It is locked, already corrected, or already has a request in progress. A rejected request can be made again.',
    },
    {
      q: 'Why is my request not with approvers?',
      a: 'It is still a Draft. Open it and click **Submit**.',
    },
    {
      q: 'Can I change a request after submitting?',
      a: 'No. Only a draft can be edited or deleted. Wait for the decision, then request again if it is rejected.',
    },
  ],
  related: ['attendance-regularization-request/detail', 'attendance-regularization', 'record-attendance', 'manual-attendance'],
})
