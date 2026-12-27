import { defineGuide } from '../../schema.js'

/**
 * One loan settlement — src/app/(admin)/loan/loan-repayments/settlements/[id]/
 */
export default defineGuide({
  key: 'loan-repayments/settlement',
  version: 1,
  updated: '2026-12-27',
  module: 'Loan',
  title: 'Loan Settlement',
  entry: {
    row: 'loan-repayments.settlements',
    route: '/loan/loan-repayments?tab=settlements',
  },
  summary: 'One request to pay a loan outside payroll: its approval, what is owed today, the payments received and their vouchers.',
  audience: 'Payroll, HR and Finance.',
  actions: [
    {
      anchor: 'loan-repayments/settlement.header',
      label: 'Header',
      does: 'Shows the status and approvers, with **Submit for Approval**, **Edit**, **Cancel** and **Delete** when they apply.',
    },
    {
      anchor: 'loan-repayments/settlement.stats',
      label: 'Summary',
      does: 'Shows what was requested, what has been received and what the loan still owes.',
    },
    {
      anchor: 'loan-repayments/settlement.receive',
      label: 'Record Payment',
      does: 'Records money that has arrived. It lowers the loan and creates the voucher.',
      permission: 'receive',
    },
    {
      anchor: 'loan-repayments/settlement.receipts',
      label: 'Payments received',
      does: 'Lists each payment and its voucher. The latest one can be voided with a reason, which puts the money back on the loan and reverses the voucher.',
    },
    {
      anchor: 'loan-repayments/settlement.proof',
      label: 'Proof of Payment',
      does: 'Holds bank slips and screenshots, as PDF, JPG or PNG up to 10 MB each.',
    },
    {
      anchor: 'loan-repayments/settlement.edit.submit',
      label: 'Save Changes',
      does: 'Saves changes to a draft settlement.',
      permission: 'update',
    },
    {
      anchor: 'loan-repayments/settlement.receive-modal.submit',
      label: 'Record Payment (form)',
      does: 'Saves the payment against the bank or cash account it went into.',
      permission: 'receive',
    },
  ],
  flows: [
    {
      id: 'record-payment',
      title: 'Record a payment from an employee',
      steps: [
        {
          anchor: 'loan-repayments/settlement.receive',
          title: 'Open the payment form',
          text: 'Once the money is in your account, click **Record Payment**. Record a cheque only after it clears.',
          next: 'click',
        },
        {
          anchor: 'loan-repayments/settlement.receive-modal.submit',
          title: 'Say where the money went',
          text: 'Enter the date and amount, and pick the bank or cash account. Record less than the full amount if the employee is paying in parts.',
          result: 'The loan balance drops, and a voucher is raised for Finance to post.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Loan Settlement',
      caption: 'Approval, amount owed, payments received and proof.',
    },
  ],
  faqs: [
    {
      q: 'The employee will not pay the rest. What now?',
      a: 'Use **Close Without the Rest**. What was received stays on the loan and payroll collects what is left.',
    },
    {
      q: 'Why can I only void the latest payment?',
      a: 'Later payments were worked out from the balance the earlier ones left, so they are undone in reverse order.',
    },
  ],
  mask: ['loan-repayments/settlement.stats', 'loan-repayments/settlement.receipts'],
  related: ['loan-repayments', 'loan-management/detail'],
})
