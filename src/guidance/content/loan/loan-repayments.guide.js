import { defineGuide } from '../../schema.js'

/**
 * Loan Repayments — src/app/(admin)/loan/loan-repayments/
 */
export default defineGuide({
  key: 'loan-repayments',
  version: 2,
  updated: '2026-12-27',
  module: 'Loan',
  title: 'Loan Repayments',
  route: '/loan/loan-repayments',
  summary: 'Everything collected on employee loans, what is still owed, and settling a loan outside payroll in one or several payments.',
  audience: 'Payroll, HR and Finance.',
  sections: [
    {
      title: 'Three tabs',
      body: '**Repayments** lists every payment, whether payroll deducted it or the employee paid it. **Settlements** follows requests to pay a loan outside payroll. **Open Loans** shows what each loan still owes, what was carried over, and the next deduction.',
    },
    {
      title: 'How a settlement works',
      body: 'HR or the employee raises it, the approvers agree to it, the employee pays, and Finance records the payment. Only that last step lowers the loan and creates the voucher. Until then payroll keeps deducting the installment as usual.',
    },
    {
      title: 'Full or part payment',
      body: '**Settle in full** closes the loan. **Part payment** lowers it, and you choose whether the employee finishes sooner or pays less each month. Either kind can be paid in several payments. Money goes to overdue installments first.',
    },
  ],
  actions: [
    {
      anchor: 'loan-repayments.filters',
      label: 'Repayment filters',
      does: 'Narrows repayments by how they were paid, date, location, department, employee or loan type. The totals follow the filters.',
    },
    {
      anchor: 'loan-repayments.kpis',
      label: 'Repayment totals',
      does: 'Shows how much was collected and how much came through payroll or settlements.',
    },
    {
      anchor: 'loan-repayments.list',
      label: 'Repayments list',
      does: 'Lists each payment with its pay period or receipt, the balance after it, and its voucher.',
    },
    {
      anchor: 'loan-repayments.settlement-filters',
      label: 'Settlement filters',
      does: 'Narrows settlements by status, type, expected date, location, department or employee.',
    },
    {
      anchor: 'loan-repayments.settlement-kpis',
      label: 'What is waiting',
      does: 'Counts settlements with approvers, those awaiting payment and those paid late. Click one to filter the list.',
    },
    {
      anchor: 'loan-repayments.settle',
      label: 'Settle a Loan',
      does: 'Opens a form that prices the loan on the day you choose, then saves a draft settlement.',
      permission: 'create',
    },
    {
      anchor: 'loan-repayments.settlements',
      label: 'Settlements list',
      does: 'Click a settlement to approve it, record a payment or see its vouchers.',
    },
    {
      anchor: 'loan-repayments.open-loan-filters',
      label: 'Open loan filters',
      does: 'Narrows open loans, including only those with installments carried over from earlier months.',
    },
    {
      anchor: 'loan-repayments.open-loans',
      label: 'Open loans list',
      does: 'Lists loans still owed. Use the row menu to settle one or open its settlement.',
    },
    {
      anchor: 'loan-repayments.settle-modal.submit',
      label: 'Save Draft',
      does: 'Saves the settlement as a draft and opens it, ready to submit for approval.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'settle-a-loan',
      title: 'Settle a loan outside payroll',
      steps: [
        {
          title: 'Open the Settlements tab',
          text: 'Choose the company, then the **Settlements** tab.',
        },
        {
          anchor: 'loan-repayments.settle',
          title: 'Start a settlement',
          text: 'Click **Settle a Loan**.',
          next: 'click',
        },
        {
          anchor: 'loan-repayments.settle-modal.submit',
          title: 'Choose the loan and what will be paid',
          text: 'Pick the loan, the expected payment date and full or part payment. Check **What is owed**, then click **Save Draft**.',
          result: 'The draft opens. Submit it for approval, and record the payment once the money arrives.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Loan Repayments',
      caption: 'Every payment collected, through payroll or a settlement.',
    },
  ],
  faqs: [
    {
      q: 'Why does the amount differ from the one that was approved?',
      a: 'Payroll may have deducted an installment since. The amount is worked out again on the day the money arrives.',
    },
    {
      q: 'What if payroll clears the loan before the employee pays?',
      a: 'The settlement closes by itself, because nothing is owed.',
    },
    {
      q: 'Why is a payment refused because of a payroll run?',
      a: 'A finalized run that is waiting for approval would take more than the loan would still owe. Approve that run first, or send it back and recalculate it after recording the payment.',
    },
  ],
  mask: ['loan-repayments.list', 'loan-repayments.settlements', 'loan-repayments.open-loans'],
  related: ['loan-repayments/settlement', 'loan-management', 'loan-calculator', 'loan-settings'],
})
