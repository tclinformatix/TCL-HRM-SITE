import { defineGuide } from '../../schema.js'

/**
 * My loan settlement — src/app/(admin)/loan/my-loans/settlements/[id]/
 */
export default defineGuide({
  key: 'my-loans/settlement',
  version: 1,
  updated: '2026-12-27',
  module: 'Loan',
  title: 'My Loan Settlement',
  entry: {
    row: 'my-loans.settlements',
    route: '/loan/my-loans?tab=settlements',
  },
  summary: 'Follow your request to pay a loan outside your salary: approval, what you owe, proof of payment and what has been received.',
  audience: 'All employees.',
  sections: [
    {
      title: 'What happens next',
      body: 'Submit the request, wait for approval, pay, then add your bank slip. Finance confirms the money, and only then does your loan go down. Your salary deduction carries on until that happens.',
    },
  ],
  actions: [
    {
      anchor: 'my-loans/settlement.header',
      label: 'Header',
      does: 'Shows the status and approvers. Submit, edit or delete a draft here, or withdraw a request that has not been paid.',
    },
    {
      anchor: 'my-loans/settlement.stats',
      label: 'Summary',
      does: 'Shows what you asked to pay, what has been received and what the loan still owes.',
    },
    {
      anchor: 'my-loans/settlement.receipts',
      label: 'Payments received',
      does: 'Lists each payment Finance has confirmed.',
    },
    {
      anchor: 'my-loans/settlement.proof',
      label: 'Proof of Payment',
      does: 'Add your bank slip or screenshot, as PDF, JPG or PNG up to 10 MB each.',
    },
    {
      anchor: 'my-loans/settlement.edit.submit',
      label: 'Save Changes',
      does: 'Saves changes to a draft request.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Loan Settlement',
      caption: 'Approval, amount owed, payments confirmed and proof.',
    },
  ],
  mask: ['my-loans/settlement.stats', 'my-loans/settlement.receipts'],
  related: ['my-loans', 'my-loans/detail'],
})
