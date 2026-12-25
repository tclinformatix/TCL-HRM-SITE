import { defineGuide } from '../../schema.js'

/**
 * Loan Reports — src/app/(admin)/loan/loan-reports/ (shared ReportHub)
 */
export default defineGuide({
  key: 'loan-reports',
  version: 1,
  updated: '2026-12-01',
  module: 'Loan',
  title: 'Loan Reports',
  route: '/loan/loan-reports',
  summary: 'Standard loan reports for registers, outstanding balances, and recovery summaries. Choose a report, apply filters, preview live on screen, then export as PDF or Excel.',
  audience: 'HR, Payroll, and Finance administrators.',
  sections: [
    {
      title: 'Exact parity between preview and export',
      body: 'Every on-screen preview is produced by the same backend report engine that generates the PDF and Excel downloads, so totals never diverge.',
    },
    {
      title: 'Company scoping',
      body: 'Select the employing company first; dependent filters (department, designation, location, employee, loan type, and pay period) scope automatically to that company.',
    },
  ],
  actions: [
    {
      anchor: 'loan-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists every available loan report. Click a report card to configure its filters and load a preview.',
    },
    {
      anchor: 'loan-reports.filters',
      label: 'Report filters',
      does: 'Sets the company and report-specific filters such as loan type, status, employee, department, and date range.',
    },
    {
      anchor: 'loan-reports.preview',
      label: 'Report preview',
      does: 'Shows the formatted report summary and tables on screen and reloads automatically when filters change.',
    },
    {
      anchor: 'loan-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Opens the print-ready PDF or downloads the Excel workbook matching the live preview.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-loan-report',
      title: 'Run and export a loan report',
      steps: [
        {
          anchor: 'loan-reports.catalogue',
          title: 'Pick a report',
          text: 'Click a loan report from the catalogue.',
          result: 'Its filter panel and preview open.',
          act: [{ anchor: 'loan-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'loan-reports.filters',
          title: 'Apply filters',
          text: 'Choose the company and narrow by loan type, status, employee, or date range.',
        },
        {
          anchor: 'loan-reports.preview',
          title: 'Inspect totals',
          text: 'Review the on-screen totals and rows.',
        },
        {
          anchor: 'loan-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
          result: 'The PDF or workbook matches the preview exactly.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Loan Reports',
      caption: 'Choose a loan report to filter, preview, and export.',
    },
  ],
  mask: ['loan-reports.preview'],
  related: ['loan-management', 'loan-repayments', 'my-loans'],
})
