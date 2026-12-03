import { defineGuide } from '../../schema.js'

/**
 * Salary Advance Reports — src/app/(admin)/salary/salary-advance-reports/
 */
export default defineGuide({
  key: 'salary-advance-reports',
  version: 1,
  updated: '2026-12-02',
  module: 'Salary Advance',
  title: 'Advance Reports',
  route: '/salary/salary-advance-reports',
  summary: 'Filterable company, pay-period, employee advance registers, and recovery breakdown reports with live on-screen previews and matching PDF/Excel downloads.',
  audience: 'HR, Payroll, and Finance administrators.',
  sections: [
    {
      title: 'Unified preview & export',
      body: 'Every report uses the same backend aggregation engine for on-screen HTML preview, PDF printouts, and Excel workbooks so reconciliation numbers never drift.',
    },
  ],
  actions: [
    {
      anchor: 'salary-advance-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists all available Salary Advance reports. Pick one to configure filters and preview.',
    },
    {
      anchor: 'salary-advance-reports.filters',
      label: 'Report filters',
      does: 'Applies Company, Pay Period, Employee, Status, and date range constraints.',
    },
    {
      anchor: 'salary-advance-reports.preview',
      label: 'Live preview',
      does: 'Displays formatted totals and rows matching the current filter state.',
    },
    {
      anchor: 'salary-advance-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Generates a print-ready PDF preview or downloads an Excel workbook matching the preview.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-advance-report',
      title: 'Run and export a salary advance report',
      steps: [
        {
          anchor: 'salary-advance-reports.catalogue',
          title: 'Select a report',
          text: 'Click a report card from the catalogue.',
          act: [{ anchor: 'salary-advance-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'salary-advance-reports.filters',
          title: 'Filter scope',
          text: 'Set Company, Pay Period, Status, or date bounds.',
        },
        {
          anchor: 'salary-advance-reports.export',
          title: 'Export results',
          text: 'Click **View PDF** or **Download Excel** once the preview matches expectations.',
          result: 'Downloaded file matches on-screen totals.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Advance Reports',
      caption: 'Report catalogue, parameter filters, live preview, and PDF/Excel export.',
    },
  ],
  mask: ['salary-advance-reports.preview'],
  related: ['salary-advance-management', 'emergency-advance-payout'],
})
