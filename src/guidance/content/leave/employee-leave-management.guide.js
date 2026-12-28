import { defineGuide } from '../../schema.js'

/**
 * Employee Leave Management — src/app/(admin)/leave-management/employee-leave-management/
 */
export default defineGuide({
  key: 'employee-leave-management',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'Employee Leave Management',
  route: '/leave-management/employee-leave-management',
  summary: 'Every leave request in the company, and the place where approvers act on them. HR can enter leave for an employee, approvers approve or reject what is waiting on them, and a summary can be exported. What each person can do depends on whether it is their turn in the approval chain.',
  audience: 'HR administrators and leave approvers.',
  sections: [
    {
      title: 'Whose turn is it?',
      body: 'A request moves through its approvers in order: line manager, department lead, then the signatory layers from layer 1 up. You can approve or reject a request only when it is your turn. Open the request and click **Signatory Approvals** to see where it stands. The Approval Center in the dashboard lists the requests waiting on you.',
    },
    {
      title: 'When a request is approved',
      body: 'On the last approval the request becomes **Approved**, the days are taken from the employee’s balance for each year the leave touches, and their attendance for those days shows leave. If a holiday is added afterwards, the days charged stay as they were.',
    },
    {
      title: 'Leave entered by HR',
      body: '**Create Leave Request** enters leave for an employee. It skips the line manager and department lead steps and goes straight to the signatory layers.',
    },
    {
      title: 'Reversing',
      body: 'Rejecting or cancelling a request that was already approved gives back exactly the days that were charged and clears the leave from attendance. It is refused when payroll has already locked attendance for any day of the leave; the message lists the dates. Ask payroll to reopen the period first.',
    },
  ],
  actions: [
    {
      anchor: 'employee-leave-management.filters.company',
      label: 'Company filter',
      does: 'Chooses the company whose requests are listed. Everything else is greyed out until one is chosen.',
    },
    {
      anchor: 'employee-leave-management.filters.employee',
      label: 'Employee filter',
      does: 'Shows only one employee’s requests.',
    },
    {
      anchor: 'employee-leave-management.filters.policy',
      label: 'Leave Policy filter',
      does: 'Shows only requests of one leave type.',
    },
    {
      anchor: 'employee-leave-management.filters.status',
      label: 'Status filter',
      does: 'Shows only Pending, Approved, Rejected or Cancelled requests.',
    },
    {
      anchor: 'employee-leave-management.filters.start_date',
      label: 'Start Date filter',
      does: 'Shows requests that start on or after this date.',
    },
    {
      anchor: 'employee-leave-management.filters.end_date',
      label: 'End Date filter',
      does: 'Shows requests that start on or before this date.',
    },
    {
      anchor: 'employee-leave-management.filters.create',
      label: 'Create Leave Request',
      does: 'Opens the form to enter leave for an employee. After saving it opens the new request.',
      permission: 'create',
    },
    {
      anchor: 'employee-leave-management.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-leave-management.filters.more',
      label: 'More Actions',
      does: 'Opens the drawer with **Export Summary** and the audit history.',
    },
    {
      anchor: 'employee-leave-management.filters.export_summary',
      label: 'Export Summary',
      does: 'Opens the form for a PDF summary of leave requests. Only shown if you may export.',
      permission: 'export',
    },
    {
      anchor: 'employee-leave-management.list',
      label: 'Leave requests list',
      does: 'One row per request with the employee, leave type, period, days, location, applied date and status. Click a row to open it and act on it.',
    },
    {
      anchor: 'employee-leave-management.list.search',
      label: 'Search',
      does: 'Finds requests by employee name, employee ID, location, department or designation.',
    },
    {
      anchor: 'employee-leave-management.multi_select',
      label: 'Multi-Select',
      does: 'Adds a tick box to each row so you can approve or reject several requests together. Click it again (**Cancel Selection**) to leave selection mode. Cancelled requests cannot be ticked. Only shown if you may use bulk actions.',
      permission: 'bulk',
    },
    {
      anchor: 'employee-leave-management.bulk_approve',
      label: 'Bulk Approve',
      does: 'Opens a confirmation for the ticked requests. Each one is approved only if it is your turn on it; the result lists what succeeded and what failed and why.',
      permission: 'bulk',
    },
    {
      anchor: 'employee-leave-management.bulk_reject',
      label: 'Bulk Reject',
      does: 'Opens a confirmation for the ticked requests, with a required reason. Each is rejected only if it is your turn on it.',
      permission: 'bulk',
    },
    {
      anchor: 'employee-leave-management.create.submit',
      label: 'Create Leave Request',
      does: 'Saves the request for the employee. It stays greyed out until the employee, leave type, dates and reason are filled in and the days fit.',
      permission: 'create',
    },
    {
      anchor: 'employee-leave-management.bulk.submit',
      label: 'Approve Selected / Reject Selected',
      does: 'Runs the action on every ticked request, oldest leave first, then shows the result for each. Rejecting without a reason shows an error and rejects nothing.',
      permission: 'bulk',
    },
    {
      anchor: 'employee-leave-management.export.submit',
      label: 'View Summary PDF',
      does: 'Opens the PDF for the dates, status and locations you chose in a new tab, where you can save it.',
      permission: 'export',
    },
  ],
  fields: [
    {
      anchor: 'employee-leave-management.create.field.employee',
      group: 'Create Leave Request',
      label: 'Employee',
      required: true,
      meaning: 'The person the leave is for. Search by name or ID.',
    },
    {
      anchor: 'employee-leave-management.create.field.leave_policy',
      group: 'Create Leave Request',
      label: 'Eligible Leave Policy',
      required: true,
      meaning: 'The leave type. Only types this employee may use now are listed: active, with approvers set, and for earned leave, once they have served the waiting months. Special leave is listed only when they have no regular leave left.',
    },
    {
      anchor: 'employee-leave-management.create.field.preview',
      group: 'Create Leave Request',
      label: 'Balance panel',
      meaning: 'For each year the dates fall in: the employee’s Entitlement, Carried Over days, Taken, Balance, Pending and Usable Now. It is the same check the save applies, so what it accepts will save.',
    },
    {
      anchor: 'employee-leave-management.create.field.leave_start_date',
      group: 'Create Leave Request',
      label: 'Start Date',
      required: true,
      meaning: 'The first day of leave.',
      rules: 'It cannot overlap another Pending or Approved leave of the same employee.',
    },
    {
      anchor: 'employee-leave-management.create.field.leave_end_date',
      group: 'Create Leave Request',
      label: 'End Date',
      required: true,
      meaning: 'The last day of leave. For one day, use the start date again.',
    },
    {
      anchor: 'employee-leave-management.create.field.duration',
      group: 'Create Leave Request',
      label: 'Requested duration',
      meaning: 'The days that will be charged. Holidays and weekly offs are left out unless the policy counts them. It turns red when the days cannot be booked.',
    },
    {
      anchor: 'employee-leave-management.create.field.leave_reason',
      group: 'Create Leave Request',
      label: 'Reason for Leave',
      required: true,
      meaning: 'Why the leave is needed. Approvers read this.',
    },
    {
      anchor: 'employee-leave-management.create.field.documents',
      group: 'Create Leave Request',
      label: 'Attach Supporting Documents',
      meaning: 'Papers that back the request. Only shown when the policy allows documents.',
      format: 'PDF, PNG, JPG or Word files, up to 5 MB each.',
    },
    {
      anchor: 'employee-leave-management.bulk.field.comments',
      group: 'Bulk Approve / Reject',
      label: 'Comments / Remarks, Rejection Reason',
      meaning: 'The comment saved on every ticked request. For approvals it is optional and starts as “Approved”. For rejections it is the reason, and is required.',
    },
    {
      anchor: 'employee-leave-management.export.field.selected_date',
      group: 'Export Summary',
      label: 'Specific Date (Optional)',
      meaning: 'One day to report on. Picking it clears the start and end dates.',
    },
    {
      anchor: 'employee-leave-management.export.field.start_date',
      group: 'Export Summary',
      label: 'Start Date',
      meaning: 'The first day of the period to report on.',
    },
    {
      anchor: 'employee-leave-management.export.field.end_date',
      group: 'Export Summary',
      label: 'End Date',
      meaning: 'The last day of the period to report on.',
    },
    {
      anchor: 'employee-leave-management.export.field.leave_status',
      group: 'Export Summary',
      label: 'Leave Status',
      meaning: 'Only include requests with this status. Leave empty for all.',
    },
    {
      anchor: 'employee-leave-management.export.field.locations',
      group: 'Export Summary',
      label: 'Locations',
      meaning: 'Only include employees working at the ticked locations. Leave all unticked for every location.',
    },
  ],
  flows: [
    {
      id: 'enter-leave',
      title: 'Enter leave for an employee',
      summary: 'Needs a leave policy with signatory layers.',
      steps: [
        {
          anchor: 'employee-leave-management.filters.company',
          title: 'Choose the company',
          text: 'Pick the company in **Company**.',
        },
        {
          anchor: 'employee-leave-management.filters.create',
          title: 'Open the form',
          text: 'Click **Create Leave Request**.',
          next: 'click',
        },
        {
          anchor: 'employee-leave-management.create.field.employee',
          title: 'Choose the employee',
          text: 'Search for the **Employee**, then pick the **Eligible Leave Policy**.',
        },
        {
          anchor: 'employee-leave-management.create.field.leave_start_date',
          title: 'Set the dates',
          text: 'Pick the **Start Date** and **End Date**, then read the balance panel.',
        },
        {
          anchor: 'employee-leave-management.create.field.leave_reason',
          title: 'Give the reason',
          text: 'Type the **Reason for Leave**.',
          fill: 'Approved personal leave',
        },
        {
          anchor: 'employee-leave-management.create.submit',
          title: 'Save',
          text: 'Click **Create Leave Request**.',
          result: 'The request opens as Pending and goes to the signatory layers.',
        },
      ],
    },
    {
      id: 'approve-one',
      title: 'Approve or reject a request',
      summary: 'You need to be the approver whose turn it is.',
      steps: [
        {
          anchor: 'employee-leave-management.filters.status',
          title: 'Find waiting requests',
          text: 'Set **Status** to Pending.',
        },
        {
          anchor: 'employee-leave-management.list',
          title: 'Open the request',
          text: 'Click the request’s row, then click **Signatory Approvals**.',
          result: 'The approvers are listed with **Approve** and **Reject** beside your name when it is your turn.',
        },
      ],
    },
    {
      id: 'approve-many',
      title: 'Approve several requests together',
      steps: [
        {
          anchor: 'employee-leave-management.multi_select',
          title: 'Start selecting',
          text: 'Click **Multi-Select**.',
          next: 'click',
        },
        {
          anchor: 'employee-leave-management.list',
          title: 'Tick the requests',
          text: 'Tick the rows to act on.',
          act: [{ anchor: 'employee-leave-management.list', do: 'tick', value: 2 }],
        },
        {
          anchor: 'employee-leave-management.bulk_approve',
          title: 'Choose the action',
          text: 'Click **Bulk Approve** (or **Bulk Reject**, which asks for a reason). A confirmation with the ticked requests opens.',
          next: 'click',
        },
        {
          anchor: 'employee-leave-management.bulk.submit',
          title: 'Confirm',
          text: 'Click **Approve Selected**.',
          result: 'A result list shows which requests were approved and why any failed.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Employee Leave Management',
      caption: 'Choose a company to see its leave requests.',
    },
    {
      id: 'create',
      title: 'Create Leave Request',
      open: ['employee-leave-management.filters.create'],
    },
    {
      id: 'export',
      title: 'Export Leave Request Summary',
      open: ['employee-leave-management.filters.more', 'employee-leave-management.filters.export_summary'],
    },
  ],
  mask: [
    'employee-leave-management.list',
    'employee-leave-management.create.field.employee',
  ],
  faqs: [
    {
      q: 'Why can’t I approve a request?',
      a: 'It is not your turn yet, or you are not an approver for this employee’s location and leave type, or it is no longer Pending. Open **Signatory Approvals** to see whose turn it is.',
    },
    {
      q: 'What does Override do?',
      a: 'Only the highest layer sees **Override Approve** and **Override Reject**. Override Approve approves ahead of the lower layers still pending, or approves a request that was rejected. Override Reject reverses an approved request or rejects ahead of the lower layers. A comment is always needed to reject.',
    },
    {
      q: 'Reject says attendance is locked.',
      a: 'Payroll has already closed one or more days of the leave, so the approved leave cannot be reversed without leaving the payslip and balance out of step. The message lists the dates. Ask payroll to reopen the period, then try again.',
    },
    {
      q: 'Bulk approve failed for some rows.',
      a: 'The result list gives the reason for each. The usual ones are that it is not your turn, the request is no longer Pending or the employee’s balance no longer covers it. The others still go through.',
    },
    {
      q: 'Why is Multi-Select missing?',
      a: 'Choose a company first, and check that you have the bulk permission.',
    },
    {
      q: 'Why is there no Delete?',
      a: 'Leave requests are never deleted, so the record of what was asked and decided stays. Cancel or reject the request instead.',
    },
    {
      q: 'Can an employee cancel their own leave?',
      a: 'Yes: Pending leave at any time, and Approved leave until 11:59 PM the day before it starts, from **My Leave Requests**. After that, the highest approval layer can reverse it with Override Reject.',
    },
  ],
  related: ['employee-leave-management/detail', 'my-leave-requests', 'leave-signatory-layers', 'leave-policy'],
})
