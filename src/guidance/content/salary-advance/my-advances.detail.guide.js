import { defineGuide } from '../../schema.js'

/**
 * My Advance Details — src/app/(admin)/salary/my-advances/[id]/
 */
export default defineGuide({
  key: 'my-advances/detail',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'My Advance Details',
  route: '/salary/my-advances/{advance}',
  entry: {
    row: 'my-advances.tabs',
    route: '/salary/my-advances',
  },
  summary: 'Full view of a personal salary advance application: approval signatories, draft edit/submit/delete controls, formal PDF download, KPI summary, and period recovery schedule.',
  audience: 'All employees.',
  actions: [
    {
      anchor: 'my-advances/detail.header',
      label: 'Header actions',
      does: 'Displays application status, approval signatory chain, **Edit**, **Submit**, **Delete** controls, and **Download Application** PDF button.',
    },
    {
      anchor: 'my-advances/detail.kpis',
      label: 'Summary KPIs',
      does: 'Displays **Advance Amount**, **Recovered**, **Outstanding**, and **Repaid From** figures.',
    },
    {
      anchor: 'my-advances/detail.sections',
      label: 'Application details',
      does: 'Shows advance details, recovery totals, approval status, and stated reason/remarks.',
    },
    {
      anchor: 'my-advances/detail.schedule',
      label: 'Recovery schedule',
      does: 'Displays the period-by-period recovery breakdown and voucher references once approved/disbursed.',
    },
  ],
  flows: [
    {
      id: 'submit-my-advance',
      title: 'Review and submit a draft advance',
      steps: [
        {
          anchor: 'my-advances/detail.header',
          title: 'Submit or edit draft',
          text: 'Review amounts in the header, make any edits while in **Draft**, then click **Submit** to send for approval.',
          permission: 'submit',
          result: 'The request enters the signatory approval workflow.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'My Advance Details',
      caption: 'Application details, signatory status, PDF export, and recovery schedule.',
    },
  ],
  mask: ['my-advances/detail.kpis'],
  related: ['my-advances', 'my-payroll-payment-collection'],
})
