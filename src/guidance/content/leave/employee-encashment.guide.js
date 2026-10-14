import { defineGuide } from '../../schema.js'

/**
 * My Encashment Requests — src/app/(admin)/leave-management/my-encashment-requests/
 * (menu key employee-encashment)
 */
export default defineGuide({
  key: 'employee-encashment',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'My Encashment Requests',
  route: '/leave-management/my-encashment-requests',
  summary: 'Leave encashment turns some of your unused earned leave into money instead of time off. Here you see how much you can encash, request it, send it for approval and follow it. Only earned leave can be encashed.',
  audience: 'Employees with an earned leave balance.',
  sections: [
    {
      title: 'How much can I encash?',
      body: 'The summary at the top gives your **Usable Earned Balance** (your earned days less any earned leave already requested and waiting), the **Max Encashable** days (the share the company allows, rounded down to whole days), the **Daily Valuation Rate** and how many **Requests Remaining** you have this year. You must have passed the waiting months since joining, have no other encashment still open, and have requests left for the year.',
    },
    {
      title: 'From request to approval',
      body: 'Saving the form creates the request as a **Draft**. Open it and click **Submit** to send it for approval; until then you can edit or cancel it. Once submitted it is **Pending** while your line manager, department head and the approvers set up for encashment decide. A Pending or Approved request counts toward your yearly limit.',
    },
    {
      title: 'What approval does',
      body: 'On the last approval the days come off your earned leave balance for the year the request was raised, even if it is approved after New Year, and the amount is worked out at the day rate. The balance is checked again at that moment: if you have since taken leave and no longer have enough days, the approval is refused. Rejecting an approved request puts the days back.',
    },
    {
      title: 'Payment',
      body: 'Approval records the days and the amount but does not add the money to a payslip automatically. Payroll arranges the payment; ask them to include it. The amount is estimated before tax and is subject to final review.',
    },
  ],
  actions: [
    {
      anchor: 'employee-encashment.banner',
      label: 'Earned Leave Encashment Summary',
      does: 'Your policy, the share of earned leave that may be encashed, whether you are eligible now and why not if you are not. It links to any request you already have open.',
    },
    {
      anchor: 'employee-encashment.filters.status',
      label: 'Status filter',
      does: 'Shows only Draft, Pending, Approved, Rejected or Cancelled requests.',
    },
    {
      anchor: 'employee-encashment.filters.year',
      label: 'Year filter',
      does: 'Shows only requests made in one year.',
    },
    {
      anchor: 'employee-encashment.filters.create',
      label: 'Request Encashment',
      does: 'Opens the request form. It is greyed out while the summary says you cannot encash.',
      permission: 'create',
    },
    {
      anchor: 'employee-encashment.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'employee-encashment.list',
      label: 'Encashment requests list',
      does: 'One row per request with the days, the amount, whether you or HR created it and its status. Click a row to open it, where you can submit, edit or cancel a Draft.',
    },
    {
      anchor: 'employee-encashment.create.submit',
      label: 'Submit Request',
      does: 'Saves the request as a Draft after checking your eligibility and the days. Open the request and click **Submit** to send it for approval.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'employee-encashment.create.field.policy_summary',
      group: 'Request Leave Encashment',
      label: 'Current Policy & Balance Details',
      meaning: 'Your Usable Earned Balance, Max Encashable days and the Daily Rate for this request, and whether you are Eligible or Policy Restricted.',
    },
    {
      anchor: 'employee-encashment.create.field.number_of_days_requested',
      group: 'Request Leave Encashment',
      label: 'Number of Days Requested',
      required: true,
      meaning: 'How many earned days to turn into money.',
      format: 'Whole number from 1 up to your Max Encashable days.',
      example: '1',
      rules: 'Cannot be more than Max Encashable. The check is repeated when you submit and when it is approved.',
    },
    {
      anchor: 'employee-encashment.create.field.payout',
      group: 'Request Leave Encashment',
      label: 'Estimated Encashment Payout',
      meaning: 'Days requested × the daily rate. The rate is your monthly salary divided by 30 (or by the days of the month, if your company pays by calendar days), rounded to the nearest whole unit.',
      rules: 'An estimate only. The final amount is set at approval and can differ if your salary changes.',
    },
    {
      anchor: 'employee-encashment.create.field.employee_comments',
      group: 'Request Leave Encashment',
      label: 'Employee Remarks / Comments',
      meaning: 'An optional note to the approvers, for example why you need the money now.',
    },
  ],
  flows: [
    {
      id: 'request',
      title: 'Encash some earned leave',
      summary: 'Needs an earned leave balance and no other open request.',
      steps: [
        {
          anchor: 'employee-encashment.banner',
          title: 'Check what you can encash',
          text: 'Read the summary: **Max Encashable** and **Requests Remaining**.',
        },
        {
          anchor: 'employee-encashment.filters.create',
          title: 'Open the form',
          text: 'Click **Request Encashment**.',
          next: 'click',
        },
        {
          anchor: 'employee-encashment.create.field.number_of_days_requested',
          title: 'Enter the days',
          text: 'Type the **Number of Days Requested**. The estimated payout updates.',
          fill: '1',
        },
        {
          anchor: 'employee-encashment.create.submit',
          title: 'Save',
          text: 'Click **Submit Request**.',
          result: 'The request opens as a Draft.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'My Encashment Requests',
      caption: 'The summary of what you can encash and your requests.',
    },
    {
      id: 'request',
      title: 'Request Leave Encashment',
      open: ['employee-encashment.filters.create'],
    },
  ],
  mask: [
    'employee-encashment.banner',
    'employee-encashment.list',
    'employee-encashment.create.field.policy_summary',
    'employee-encashment.create.field.payout',
  ],
  faqs: [
    {
      q: 'Why is Request Encashment greyed out?',
      a: 'The summary says why: you may not have served the waiting months, may have no earned balance to spare, may have reached this year’s limit, or may already have a Draft or Pending request. Finish or cancel that one first.',
    },
    {
      q: 'The message said "submitted" but the status is Draft.',
      a: 'Saving creates a Draft. Open the request and click **Submit** to send it to your approvers.',
    },
    {
      q: 'Why can I encash fewer days than my balance?',
      a: 'The company allows only a share of your usable balance, rounded down to whole days. At 10%, 25 days gives 2.',
    },
    {
      q: 'Will the money come with my salary automatically?',
      a: 'Not yet. Approval takes the days off your balance and records the amount, but the payment itself is arranged with payroll. Ask them to include it.',
    },
    {
      q: 'Can I cancel an approved encashment?',
      a: 'No. You can cancel only a Draft. Ask HR if an approved request must be reversed; reversing it gives the days back.',
    },
    {
      q: 'Why was my approval refused for balance?',
      a: 'The balance is checked again when the last approver acts. If you took earned leave in the meantime and fewer days remain than you asked for, the approval is refused. Cancel and ask for fewer days.',
    },
  ],
  related: ['hr-encashment', 'leave-policy', 'my-leave-requests'],
})
