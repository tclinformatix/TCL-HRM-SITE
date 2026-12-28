import { defineGuide } from '../../schema.js'

/**
 * My Leave Requests — src/app/(admin)/leave-management/my-leave-requests/
 * (tabs: My Requests, Leave Balance; apply form: modals/CreateLeaveRequestModal.jsx)
 */
export default defineGuide({
  key: 'my-leave-requests',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'My Leave Requests',
  route: '/leave-management/my-leave-requests',
  summary: 'Your own leave. Apply for leave, see where each request stands in its approval, cancel a request you no longer need, and check how many days you have left. A request goes to your approvers in order and, once the last one approves, the days are taken from your balance and your attendance shows you on leave.',
  audience: 'Every employee.',
  sections: [
    {
      title: 'What happens to a request',
      body: 'A new request is **Pending**. It is approved or rejected by the people set up for your leave type: first your line manager and department lead if the policy asks for them, then the signatory layers in order. When the last one approves it becomes **Approved**, the days are charged to your balance and your attendance for those days shows leave. If anyone rejects it, it becomes **Rejected** and nothing is charged.',
    },
    {
      title: 'Changing your mind',
      body: 'You can cancel a **Pending** request at any time. You can cancel an **Approved** request until 11:59 PM on the day before the leave starts; after that, ask HR. Cancelling an approved leave gives back exactly the days that were charged, and your attendance for the leave days is cleared. A Pending request can be edited only until someone has approved or rejected it.',
    },
    {
      title: 'Balances are kept per year',
      body: 'Each year has its own balance. A leave that runs over New Year is charged to both years for the days that fall in each, and each year must have enough days. The panel in the form shows this year by year before you submit.',
    },
  ],
  actions: [
    {
      anchor: 'my-leave-requests.tab.requests',
      label: 'My Requests tab',
      does: 'Lists every leave request you have made with its dates, type, length and status.',
    },
    {
      anchor: 'my-leave-requests.tab.balance',
      label: 'Leave Balance tab',
      does: 'Shows your balance for each leave type in the chosen year: days given, carried in, taken, pending and left.',
    },
    {
      anchor: 'my-leave-requests.filters.company',
      label: 'Company filter',
      does: 'Chooses the company when you work for more than one.',
    },
    {
      anchor: 'my-leave-requests.filters.policy',
      label: 'Leave Policy filter',
      does: 'Shows only requests of one leave type.',
    },
    {
      anchor: 'my-leave-requests.filters.status',
      label: 'Status filter',
      does: 'Shows only Pending, Approved, Rejected or Cancelled requests.',
    },
    {
      anchor: 'my-leave-requests.filters.start_date',
      label: 'Start Date filter',
      does: 'Shows requests that start on or after this date.',
    },
    {
      anchor: 'my-leave-requests.filters.end_date',
      label: 'End Date filter',
      does: 'Shows requests that start on or before this date. Together with Start Date it finds requests starting inside a period.',
    },
    {
      anchor: 'my-leave-requests.filters.year',
      label: 'Year (Leave Balance tab)',
      does: 'Chooses the year whose balances are shown.',
    },
    {
      anchor: 'my-leave-requests.filters.create',
      label: 'Apply for Leave',
      does: 'Opens the application form. After you submit, it opens the new request.',
      permission: 'create',
    },
    {
      anchor: 'my-leave-requests.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'my-leave-requests.list',
      label: 'Leave requests list',
      does: 'One row per request. Click a row to open it, see the approvers and cancel or edit it. The row action **Export PDF** opens the request as a PDF in a new tab, if you may export.',
    },
    {
      anchor: 'my-leave-requests.balance',
      label: 'Balance breakdown',
      does: 'Summary tiles first (Usable Now, Total Utilized, Pending Approval, Leave Policies), then one card per leave type with its quota and days used, held and left, and a table of the same figures.',
    },
    {
      anchor: 'my-leave-requests.create.submit',
      label: 'Submit Application',
      does: 'Sends the request to the first approver. It stays greyed out until the type, both dates and the reason are filled in and the days fit your balance.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'my-leave-requests.create.field.leave_policy',
      group: 'Apply for Leave',
      label: 'Leave Type',
      required: true,
      meaning: 'The kind of leave you want. Only types you may use now are listed: active, with approvers set, and, for earned leave, once you have served the waiting months. Special leave is offered only when you have no regular leave left to use.',
    },
    {
      anchor: 'my-leave-requests.create.field.preview',
      group: 'Apply for Leave',
      label: 'Balance panel',
      meaning: 'For each year the dates fall in: the Entitlement, days Carried Over, days Taken, Balance, days Pending on other requests and what is Usable Now. It is worked out by the same rule that checks your submission, so what it shows is what will be accepted. **View Policy Terms** shows the policy’s terms.',
    },
    {
      anchor: 'my-leave-requests.create.field.leave_start_date',
      group: 'Apply for Leave',
      label: 'Start Date',
      required: true,
      meaning: 'The first day of leave.',
      rules: 'Cannot be before today unless the policy allows backdated requests. It cannot overlap another Pending or Approved leave of yours.',
    },
    {
      anchor: 'my-leave-requests.create.field.leave_end_date',
      group: 'Apply for Leave',
      label: 'End Date',
      required: true,
      meaning: 'The last day of leave. For one day, use the same date as the start.',
      rules: 'Cannot be before the start date.',
    },
    {
      anchor: 'my-leave-requests.create.field.duration',
      group: 'Apply for Leave',
      label: 'Requested duration',
      meaning: 'How many days will be charged. Holidays and weekly offs are left out unless the policy counts them, and a range made only of such days is refused. It turns red when the days cannot be booked.',
    },
    {
      anchor: 'my-leave-requests.create.field.leave_reason',
      group: 'Apply for Leave',
      label: 'Reason for Leave',
      required: true,
      meaning: 'Why you need the leave. Approvers read this when they decide.',
    },
    {
      anchor: 'my-leave-requests.create.field.documents',
      group: 'Apply for Leave',
      label: 'Supporting Documents',
      meaning: 'A medical certificate or any paper that backs the request. Only shown when the policy allows documents.',
      format: 'PDF, PNG, JPG or Word files, up to 5 MB each.',
    },
  ],
  flows: [
    {
      id: 'apply',
      title: 'Apply for leave',
      summary: 'You need a leave balance and approvers set up for the leave type.',
      steps: [
        {
          anchor: 'my-leave-requests.filters.create',
          title: 'Open the form',
          text: 'Click **Apply for Leave**.',
          next: 'click',
        },
        {
          anchor: 'my-leave-requests.create.field.leave_policy',
          title: 'Choose the leave type',
          text: 'Pick the **Leave Type**.',
          result: 'The balance panel shows your days for the year.',
          act: [{ anchor: 'my-leave-requests.create.field.leave_policy', do: 'choose' }],
        },
        {
          anchor: 'my-leave-requests.create.field.leave_start_date',
          title: 'Set the dates',
          text: 'Pick the **Start Date** and the **End Date**.',
          act: [
            { anchor: 'my-leave-requests.create.field.leave_start_date', do: 'date' },
            { anchor: 'my-leave-requests.create.field.leave_end_date', do: 'date' },
          ],
        },
        {
          anchor: 'my-leave-requests.create.field.preview',
          title: 'Check the days',
          text: 'Read the balance panel. Fix the dates if it says the days cannot be booked.',
        },
        {
          anchor: 'my-leave-requests.create.field.leave_reason',
          title: 'Give the reason',
          text: 'Type the **Reason for Leave**.',
          fill: 'Family function',
        },
        {
          anchor: 'my-leave-requests.create.submit',
          title: 'Submit',
          text: 'Click **Submit Application**.',
          result: 'The request opens as Pending and your approvers are told.',
        },
      ],
    },
    {
      id: 'check-balance',
      title: 'Check how many days you have left',
      steps: [
        {
          anchor: 'my-leave-requests.tab.balance',
          title: 'Open the tab',
          text: 'Click **Leave Balance**.',
          next: 'click',
        },
        {
          anchor: 'my-leave-requests.filters.year',
          title: 'Choose the year',
          text: 'Pick the **Year**.',
        },
        {
          anchor: 'my-leave-requests.balance',
          title: 'Read your balances',
          text: 'The tiles give the totals; each card below shows one leave type: quota, days used, held by pending requests and days usable now.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'requests',
      title: 'My Leave Requests',
      caption: 'Your requests and where each one stands.',
    },
    {
      id: 'apply',
      title: 'Apply for Leave',
      open: ['my-leave-requests.filters.create'],
    },
    {
      id: 'balance',
      title: 'My Leave Requests — Leave Balance',
      open: ['my-leave-requests.tab.balance'],
    },
  ],
  mask: ['my-leave-requests.list', 'my-leave-requests.balance'],
  faqs: [
    {
      q: 'Why can’t I submit?',
      a: 'The button stays grey until the type, dates and reason are filled in and the balance panel accepts the days. If the panel says the days cannot be booked, shorten the dates or check your balance.',
    },
    {
      q: 'The leave type I want is not listed.',
      a: 'It may be inactive, may have no approvers set for your location, may be earned leave you are not yet eligible for, or may be special leave while you still have regular leave. Ask HR.',
    },
    {
      q: 'Can I cancel a leave that was already approved?',
      a: 'Yes, until 11:59 PM on the day before it starts. Open the request and use **Cancel**. After that, or if payroll has already run for those days, ask HR.',
    },
    {
      q: 'I cancelled, but cancel is refused for locked attendance.',
      a: 'Payroll has already closed one of the days in the request, so the leave cannot be reversed without leaving your payslip and balance out of step. The message lists the dates; ask payroll to reopen the period.',
    },
    {
      q: 'Why can’t I edit my request?',
      a: 'A request can be edited only while it is Pending and nobody has approved or rejected it yet. After that, cancel it and apply again.',
    },
    {
      q: 'Who is looking at my request now?',
      a: 'Open the request and click **Signatory Approvals** to see each approver, their decision and their comments.',
    },
  ],
  related: ['my-leave-requests/detail', 'leave-balance', 'employee-encashment'],
})
