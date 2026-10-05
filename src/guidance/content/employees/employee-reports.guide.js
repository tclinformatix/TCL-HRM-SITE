import { defineGuide } from '../../schema.js'

/**
 * Employee Reports — src/app/(admin)/employees/employee-reports/ (shared ReportHub)
 */
export default defineGuide({
  key: 'employee-reports',
  version: 1,
  updated: '2026-10-04',
  module: 'Employees',
  title: 'Employee Reports',
  route: '/employees/employee-reports',
  summary: 'Four ready-made reports on your workforce: the roster, joiners and leavers, how complete employee records are, and who reports to whom. Pick one, set its filters, read it on screen, then open the PDF or download the Excel workbook.',
  audience: 'HR administrators and managers.',
  sections: [
    {
      title: 'The four reports',
      body: '**Employee Master** is the roster, summarised by location, department, designation and status. **Headcount Movement** shows opening headcount, joiners, leavers and closing headcount month by month. **Profile Completeness** lists employees missing their personal, contact, emergency contact, education or nationality records. **Org Structure** shows who reports to whom, the span of control per manager, and structural faults.',
    },
    {
      title: 'Reading the gaps',
      body: 'Each report says what it could not work out, for example joiners with no joining date or employees with no reporting line, instead of leaving that to look like a zero. Bank details appear in **Profile Completeness** as a payroll prerequisite, not as a missing record.',
    },
    {
      title: 'Company first',
      body: 'Every report needs a company. Choose it first; the other filters then list that company’s locations, departments and designations.',
    },
  ],
  actions: [
    {
      anchor: 'employee-reports.catalogue',
      label: 'Report catalogue',
      does: 'The available reports. Click a report to set its filters.',
    },
    {
      anchor: 'employee-reports.filters',
      label: 'Report filters',
      does: 'The company, and the filters for the open report: location, employment status, department, designation, a search, an **As At Date** or a date range. Chosen filters show as chips you can remove.',
    },
    {
      anchor: 'employee-reports.preview',
      label: 'Report preview',
      does: 'The report as it will print, with its totals, tables and charts. It reloads when you change a filter.',
    },
    {
      anchor: 'employee-reports.export',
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
          anchor: 'employee-reports.catalogue',
          title: 'Pick a report',
          text: 'Click the report you want.',
          result: 'Its filters and a preview open.',
        },
        {
          anchor: 'employee-reports.filters',
          title: 'Set the filters',
          text: 'Choose the company first, then narrow by location, department or dates.',
        },
        { anchor: 'employee-reports.preview', title: 'Review it', text: 'Read the report on screen.' },
        {
          anchor: 'employee-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
          result: 'The file opens or downloads.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'The Employee Reports page',
      caption: 'Choose a report from the catalogue.',
    },
  ],
  faqs: [
    {
      q: 'Why can’t I see the PDF and Excel buttons?',
      a: 'Your role is not allowed to export. Ask an administrator.',
    },
    {
      q: 'Why are some employees missing from Headcount Movement?',
      a: 'They have no usable joining or leaving date on their record. The report lists them separately so they are not silently left out.',
    },
    {
      q: 'The report is empty.',
      a: 'Choose a company first; every report needs one.',
    },
  ],
  related: ['employee', 'employee-hierarchy'],
})
