import { defineGuide } from '../../schema.js'

/**
 * Attendance Reports — src/app/(admin)/attendance/attendance-reports/ (shared ReportHub)
 */
export default defineGuide({
  key: 'attendance-reports',
  version: 1,
  updated: '2026-10-06',
  module: 'Attendance',
  title: 'Attendance Reports',
  route: '/attendance/attendance-reports',
  summary: 'Three ready-made reports on attendance over a period: a daily register, a per-employee summary with the attendance rate, and a list of exceptions that need attention. Pick one, set its filters, read it on screen, then open the PDF or download the Excel workbook.',
  audience: 'HR administrators and managers.',
  sections: [
    {
      title: 'The three reports',
      body: '**Attendance Register** lists every employee for every day: status, punches, hours, overtime and lateness, with a subtotal per person. Days with no record are named as a holiday, a weekly off or a gap. **Attendance Summary** gives one row per employee with the working days owed, the days credited and the attendance rate, rolled up by department and location. **Attendance Exceptions** lists absences, half-punched days, late arrivals, records the system does not fully trust and owed days that were never recorded.',
    },
    {
      title: 'Working days and coverage',
      body: 'Working days exclude holidays, weekly offs and days with no shift assigned. Every report also says how much of the period was actually recorded, so a gap in the data is not mistaken for good attendance.',
    },
    {
      title: 'One definition of the rate',
      body: 'The attendance rate here is the same figure shown on the HR analytics tab and in the PDF and Excel exports of the same employee and period, and it never exceeds 100%.',
    },
    {
      title: 'Company first',
      body: 'Every report needs a company. Choose it first; the other filters then list that company’s locations, departments and designations.',
    },
  ],
  actions: [
    {
      anchor: 'attendance-reports.catalogue',
      label: 'Report catalogue',
      does: 'The available reports. Click a report to set its filters.',
    },
    {
      anchor: 'attendance-reports.filters',
      label: 'Report filters',
      does: 'The company, location, department, designation, a search and a date range, plus **Exception Type** and **Late From (minutes)** for the exceptions report. Chosen filters show as chips you can remove.',
    },
    {
      anchor: 'attendance-reports.preview',
      label: 'Report preview',
      does: 'The report as it will print, with its totals and tables. It reloads when you change a filter.',
    },
    {
      anchor: 'attendance-reports.export',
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
          anchor: 'attendance-reports.catalogue',
          title: 'Pick a report',
          text: 'Click **Attendance Register**, **Attendance Summary** or **Attendance Exceptions**.',
          result: 'Its filters and a preview open.',
        },
        {
          anchor: 'attendance-reports.filters',
          title: 'Set the filters',
          text: 'Choose the company first, then the period, and narrow by location, department or designation.',
        },
        { anchor: 'attendance-reports.preview', title: 'Review it', text: 'Read the report on screen.' },
        {
          anchor: 'attendance-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
          result: 'The file opens or downloads, with the same numbers as the preview.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'The Attendance Reports page',
      caption: 'Choose a report from the catalogue.',
    },
  ],
  faqs: [
    {
      q: 'Why can’t I see the PDF and Excel buttons?',
      a: 'Your role is not allowed to export. Ask an administrator.',
    },
    {
      q: 'Why does a report say part of the period was not recorded?',
      a: 'Attendance for those days was never fetched or entered. Run **Sync BioTime** on **Attendance Records** for the period, then reload the report.',
    },
    {
      q: 'Why is the attendance rate not what I expected?',
      a: 'The rate is days credited over working days owed. Holidays, weekly offs and days with no shift are not counted as owed.',
    },
    {
      q: 'The report is empty.',
      a: 'Choose a company and a date range first; every report needs both.',
    },
  ],
  related: ['record-attendance', 'attendance-settings', 'holiday'],
})
