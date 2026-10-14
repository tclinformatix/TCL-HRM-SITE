import { defineGuide } from '../../schema.js'

/**
 * Employee Encashment Management — src/app/(admin)/leave-management/employee-encashment/
 * (menu key hr-encashment)
 */
export default defineGuide({
  key: 'hr-encashment',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'Employee Encashment Management',
  route: '/leave-management/employee-encashment',
  summary: 'Every leave encashment request in the company. HR can raise one on an employee’s behalf, follow it through approval and see what was paid out in days and amount. Only earned leave can be encashed, within the limits of the earned leave policy.',
  audience: 'HR administrators and payroll.',
  sections: [
    {
      title: 'What you see here',
      body: 'Requests that employees have submitted (Pending, Approved, Rejected, Cancelled) and the requests HR created. An employee’s own Drafts are private to them and are not listed. A request HR creates stays a Draft until someone opens it and clicks **Submit**.',
    },
    {
      title: 'Limits',
      body: 'The same rules apply as for employees: the employee must have passed the waiting months, have no other open request, have requests left this year, and ask for no more than the policy’s share of their usable earned balance (rounded down to whole days). The limits are checked again when you submit and when the request is approved.',
    },
    {
      title: 'What approval does',
      body: 'On the last approval the days are taken from the earned leave balance of the year the request was raised (even if approved after New Year) after checking the balance once more, and the amount is worked out at the day rate. Rejecting an approved request puts the days back and clears the amount. The amount is recorded but not added to a payslip automatically; payroll arranges payment.',
    },
  ],
  actions: [
    {
      anchor: 'hr-encashment.filters.company',
      label: 'Company filter',
      does: 'Chooses the company whose requests are listed.',
    },
    {
      anchor: 'hr-encashment.filters.employee',
      label: 'Employee filter',
      does: 'Shows only one employee’s requests.',
    },
    {
      anchor: 'hr-encashment.filters.status',
      label: 'Status filter',
      does: 'Shows only Draft, Pending, Approved, Rejected or Cancelled requests.',
    },
    {
      anchor: 'hr-encashment.filters.year',
      label: 'Year filter',
      does: 'Shows only requests made in one year.',
    },
    {
      anchor: 'hr-encashment.filters.create',
      label: 'Create Encashment Request',
      does: 'Opens the form to raise a request for an employee. After saving it opens the request as a Draft.',
      permission: 'create',
    },
    {
      anchor: 'hr-encashment.filters.reset',
      label: 'Reset',
      does: 'Clears the filters. It is greyed out while none is applied.',
    },
    {
      anchor: 'hr-encashment.list',
      label: 'Encashment requests list',
      does: 'One row per request with the employee, days, amount, whether HR or the employee created it and the status. Click a row to open it, where a Draft can be submitted, edited or cancelled and the approvers’ decisions are shown.',
    },
    {
      anchor: 'hr-encashment.list.search',
      label: 'Search',
      does: 'Finds requests by employee name or ID.',
    },
    {
      anchor: 'hr-encashment.create.submit',
      label: 'Create Request',
      does: 'Saves the request as a Draft for the employee. It stays greyed out until an employee and a valid number of days are set.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'hr-encashment.create.field.employee',
      group: 'Create Employee Encashment Request',
      label: 'Select Employee',
      required: true,
      meaning: 'The person the request is for. Choosing them loads their earned leave position.',
    },
    {
      anchor: 'hr-encashment.create.field.policy_summary',
      group: 'Create Employee Encashment Request',
      label: 'Employee Encashment Policy & Balances',
      meaning: 'The employee’s earned leave balance, the most they may encash, the daily rate and the requests they have left this year, and whether they are Eligible or Policy Restricted.',
    },
    {
      anchor: 'hr-encashment.create.field.number_of_days_requested',
      group: 'Create Employee Encashment Request',
      label: 'Number of Days Requested',
      required: true,
      meaning: 'How many of the employee’s earned days to turn into money.',
      format: 'Whole number from 1 up to Max Encashable.',
      example: '1',
    },
    {
      anchor: 'hr-encashment.create.field.payout',
      group: 'Create Employee Encashment Request',
      label: 'Estimated Encashment Payout',
      meaning: 'Days × the daily rate (monthly salary ÷ 30, or ÷ the days of the month if the company pays by calendar days, rounded to a whole unit). The final amount is set at approval.',
      rules: 'Without an active salary structure or company payroll settings there is no rate, and an approval records the amount as 0. Fix the salary setup before approving.',
    },
    {
      anchor: 'hr-encashment.create.field.employee_comments',
      group: 'Create Employee Encashment Request',
      label: 'Remarks / Comments',
      meaning: 'An optional note for the approvers.',
    },
  ],
  flows: [
    {
      id: 'create',
      title: 'Raise an encashment for an employee',
      summary: 'The employee needs an earned leave balance and an active salary structure.',
      steps: [
        {
          anchor: 'hr-encashment.filters.company',
          title: 'Choose the company',
          text: 'Pick the company in **Company**.',
        },
        {
          anchor: 'hr-encashment.filters.create',
          title: 'Open the form',
          text: 'Click **Create Encashment Request**.',
          next: 'click',
        },
        {
          anchor: 'hr-encashment.create.field.employee',
          title: 'Choose the employee',
          text: 'Pick the person in **Select Employee** and read their policy summary.',
        },
        {
          anchor: 'hr-encashment.create.field.number_of_days_requested',
          title: 'Enter the days',
          text: 'Type the **Number of Days Requested**.',
          fill: '1',
        },
        {
          anchor: 'hr-encashment.create.submit',
          title: 'Save',
          text: 'Click **Create Request**.',
          result: 'The request opens as a Draft. Click **Submit** on it to send it for approval.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Employee Encashment Management',
      caption: 'Choose a company to see its encashment requests.',
    },
    {
      id: 'create',
      title: 'Create Employee Encashment Request',
      open: ['hr-encashment.filters.create'],
    },
  ],
  mask: [
    'hr-encashment.list',
    'hr-encashment.create.field.employee',
    'hr-encashment.create.field.policy_summary',
    'hr-encashment.create.field.payout',
  ],
  faqs: [
    {
      q: 'Why do I not see an employee’s Draft?',
      a: 'An employee’s own Drafts are private until they submit them. Drafts that HR created are shown.',
    },
    {
      q: 'The employee is Policy Restricted.',
      a: 'The summary lists the reasons: not enough months of service, no earned balance to spare, the yearly request limit reached or another request still open. Resolve it or wait.',
    },
    {
      q: 'Where does the money go after approval?',
      a: 'Approval takes the days off the balance and records the amount; it is not yet added to a payslip. Arrange the payment with payroll.',
    },
    {
      q: 'Approval was refused for the balance.',
      a: 'The balance is checked again at approval. If the employee took earned leave in the meantime and fewer days are left than requested, it is refused. Cancel the request and raise a smaller one.',
    },
    {
      q: 'How do I reverse an approved encashment?',
      a: 'Reject it from the approval workflow. The days go back to the balance of the year it was raised and the amount is cleared.',
    },
  ],
  related: ['employee-encashment', 'leave-policy', 'leave-reports'],
})
