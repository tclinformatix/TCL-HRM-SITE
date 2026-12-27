import { defineGuide } from '../../schema.js'

/**
 * My Loans — src/app/(admin)/loan/my-loans/
 */
export default defineGuide({
  key: 'my-loans',
  version: 2,
  updated: '2026-12-27',
  module: 'Loan',
  title: 'My Loans',
  route: '/loan/my-loans',
  summary: 'Employee self-service loan portfolio: inspect outstanding balances, next payroll deduction, active repayment schedules, draft or pending applications, closed loan history, and paying a loan off outside your salary.',
  audience: 'All employees.',
  sections: [
    {
      title: 'Portfolio tabs',
      body: '**My Active Loans** displays each active loan with its period-by-period repayment schedule. **Awaiting Approval** holds draft and submitted applications you can edit, submit, or delete before approval starts. **Settlements** follows your requests to pay a loan outside your salary. **History** lists settled, rejected, and cancelled loans.',
    },
    {
      title: 'Applying for a loan',
      body: 'Click **Apply for a Loan**, choose a loan policy to view its amount and tenure ceilings, confirm the suggested recovery start date, and save as Draft. Submit when ready for signatory review.',
    },
  ],
  actions: [
    {
      anchor: 'my-loans.apply',
      label: 'Apply for a Loan',
      does: 'Opens the self-service loan application form pre-scoped to your employing company.',
      permission: 'create',
    },
    {
      anchor: 'my-loans.kpis',
      label: 'Portfolio KPI strip',
      does: 'Shows Total Outstanding, Next Deduction, Total Borrowed, and Total Repaid at a glance.',
    },
    {
      anchor: 'my-loans.tabs',
      label: 'Portfolio tabs',
      does: 'Switches between **My Active Loans**, **Awaiting Approval**, **Settlements**, and **History**.',
    },
    {
      anchor: 'my-loans.settle',
      label: 'Settle Loan',
      does: 'Asks to pay off all or part of the selected loan yourself. Shows what you owe on the day you choose.',
      permission: 'create',
    },
    {
      anchor: 'my-loans.settlements',
      label: 'My settlements',
      does: 'Lists your settlement requests. Click one to follow it or add your proof of payment.',
    },
    {
      anchor: 'my-loans.apply-modal.submit',
      label: 'Submit Loan Application',
      does: 'Creates a new draft loan application in the Awaiting Approval tab.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'apply-for-loan',
      title: 'Apply for a new loan',
      steps: [
        {
          anchor: 'my-loans.apply',
          title: 'Open the application form',
          text: 'Click **Apply for a Loan**.',
          next: 'click',
        },
        {
          anchor: 'my-loans.apply-modal.submit',
          title: 'Enter loan details and submit draft',
          text: 'Choose a **Loan Type**, enter the amount, installment count, and recovery start date, then click **Submit Loan Application**.',
          result: 'The draft request appears under Awaiting Approval ready to be submitted to approvers.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'portfolio',
      title: 'My Loans',
      caption: 'Personal loan KPIs, active repayment schedules, pending applications, and history.',
    },
    {
      id: 'apply',
      title: 'Apply for a Loan',
      open: ['my-loans.apply'],
    },
  ],
  mask: ['my-loans.kpis', 'my-loans.tabs'],
  related: ['my-loans/detail', 'my-loans/settlement', 'loan-calculator', 'loan-management'],
})
