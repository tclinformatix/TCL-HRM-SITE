import { defineGuide } from '../../schema.js'

/**
 * Leave Reports — src/app/(admin)/leave-management/leave-reports/ (shared ReportHub)
 */
export default defineGuide({
  key: 'leave-reports',
  version: 1,
  updated: '2026-10-08',
  module: 'Leave Management',
  title: 'Leave Reports',
  route: '/leave-management/leave-reports',
  summary: 'Three ready-made reports on leave: a register of requests, the balance every employee holds, and what the unused encashable leave would cost to pay out. Pick one, set its filters, read it on screen, then open the PDF or download the Excel workbook.',
  audience: 'HR administrators and managers.',
  sections: [
    {
      title: 'The three reports',
      body: '**Leave Register** lists every leave request whose dates overlap the period, so leave someone is on right now is never missing: type, dates, days, status, replacement and reason, summarised by leave type, status and department. **Leave Balance** gives entitlement, carry-forward, days used and days available per employee and leave type for a year, taken from the leave module’s own balance rule, and names the balances not opened yet. **Leave Liability** values the unused earned leave that could be encashed, at the same day rate an approved encashment is paid at. Only earned leave can be encashed, so only earned leave carries a liability.',
    },
    {
      title: 'Company first',
      body: 'Every report needs a company. Choose it first; the other filters then list that company’s locations, departments, designations and leave types.',
    },
  ],
  actions: [
    {
      anchor: 'leave-reports.catalogue',
      label: 'Report catalogue',
      does: 'The available reports. Click a report to set its filters.',
    },
    {
      anchor: 'leave-reports.filters',
      label: 'Report filters',
      does: 'The company and the filters of the chosen report: leave type, status, location, department, designation, employee, and a date range or a year. Chosen filters show as chips you can remove.',
    },
    {
      anchor: 'leave-reports.preview',
      label: 'Report preview',
      does: 'The report as it will print, with its totals and tables. It reloads when you change a filter.',
    },
    {
      anchor: 'leave-reports.export',
      label: 'View PDF / Download Excel',
      does: '**View PDF** opens the report as a PDF. **Download Excel** downloads the same report as a workbook. Only shown if you may export.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-report',
      title: 'Run a report',
      steps: [
        {
          anchor: 'leave-reports.catalogue',
          title: 'Pick a report',
          text: 'Click **Leave Register**, **Leave Balance** or **Leave Liability**.',
          result: 'Its filters and a preview open.',
          act: [{ anchor: 'leave-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'leave-reports.filters',
          title: 'Set the filters',
          text: 'Choose the company first, then the period or year, and narrow by leave type, location or department.',
        },
        { anchor: 'leave-reports.preview', title: 'Review it', text: 'Read the report on screen.' },
        {
          anchor: 'leave-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
          result: 'The file opens or downloads with the same numbers as the preview.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Leave Reports',
      caption: 'The three reports.',
    },
  ],
  mask: ['leave-reports.preview'],
  faqs: [
    {
      q: 'Why is an employee missing from the Leave Balance report?',
      a: 'Balances open when an employee first applies for a leave type in a year. The report lists the balances not opened yet separately instead of hiding them, and explains what that means.',
    },
    {
      q: 'Why is the liability zero?',
      a: 'Only earned leave is encashable, so a company with no earned leave policy, or no unused earned days, shows no liability.',
    },
    {
      q: 'Why does the register show leave that began before the period?',
      a: 'A request is listed when its dates overlap the period, so leave that started earlier and runs into it is included.',
    },
  ],
  related: ['my-leave-requests', 'leave-balance', 'hr-encashment'],
})
