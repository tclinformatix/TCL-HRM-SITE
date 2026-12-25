import { defineGuide } from '../../schema.js'

/**
 * My Advances — src/app/(admin)/salary/my-advances/
 */
export default defineGuide({
  key: 'my-advances',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'My Advances',
  route: '/salary/my-advances',
  summary: 'Employee self-service portal to check advance headroom, request single-period salary advances, switch to an Early Payout when payroll is already approved, and track recovery schedules.',
  audience: 'All employees.',
  sections: [
    {
      title: 'Headroom & single-period recovery',
      body: 'Every salary advance is repaid in full from one chosen pay period. Pick the **Repaid From** pay period in the request modal to see your live basic-salary and projected net-pay caps before typing an amount.',
    },
    {
      title: 'Already-approved payroll runs',
      body: 'If payroll for the chosen pay period is already approved, the modal blocks raising a duplicate advance and offers a direct pre-filled link to **My Early Payouts**.',
    },
  ],
  actions: [
    {
      anchor: 'my-advances.apply',
      label: 'Apply for an Advance',
      does: 'Opens the advance application dialog with live headroom calculation and early-payout redirection if payroll is approved.',
      permission: 'create',
    },
    {
      anchor: 'my-advances.kpis',
      label: 'Portfolio KPIs',
      does: 'Summarizes **Total Outstanding**, **Next Recovery**, **Total Advanced**, and **Total Recovered** across all your advances.',
    },
    {
      anchor: 'my-advances.tabs',
      label: 'Portfolio tabs',
      does: 'Switches between **My Active Advances** (live recovery breakdown), **Awaiting Approval** (edit, submit, or delete drafts), and **History**.',
    },
    {
      anchor: 'my-advances.create.field.recovery_start_period',
      label: 'Repaid From (Pay Period)',
      does: 'Selects the pay period that will recover the advance and triggers live headroom evaluation.',
      permission: 'create',
    },
    {
      anchor: 'my-advances.create.field.advance_amount',
      label: 'Advance Amount',
      does: 'Enters the requested advance amount, validated against both Zod limits and server headroom caps.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'apply-salary-advance',
      title: 'Request a salary advance',
      steps: [
        {
          anchor: 'my-advances.apply',
          title: 'Open the application form',
          text: 'Click **Apply for an Advance** in the page header.',
          permission: 'create',
        },
        {
          anchor: 'my-advances.create.field.recovery_start_period',
          title: 'Pick the recovery pay period',
          text: 'Choose the pay period to inspect your live borrowing limit (or follow the Early Payout prompt if payroll is already approved).',
        },
        {
          anchor: 'my-advances.create.field.advance_amount',
          title: 'Enter amount & reason',
          text: 'Enter an amount within your ceiling, state your reason, and save the draft to submit from the detail page or **Awaiting Approval** tab.',
          result: 'The draft request is created and can be submitted to your approvers.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'overview',
      title: 'My Advances',
      caption: 'Personal salary advance portfolio, active recovery breakdown, and draft applications.',
    },
  ],
  mask: ['my-advances.kpis'],
  related: ['my-advances/detail', 'my-payroll-payment-collection', 'salary-advance-management'],
})
