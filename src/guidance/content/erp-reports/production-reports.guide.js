import { defineGuide } from '../../schema.js'

/**
 * Production Reports — src/app/(admin)/production-management/production-reports/ (ReportHubPage)
 */
export default defineGuide({
  key: 'production-reports',
  version: 1,
  updated: '2026-12-06',
  module: 'Production Management',
  title: 'Production Reports',
  route: '/production-management/production-reports',
  summary:
    'Manufacturing and plant reporting covering production orders, yield, material consumption, WIP valuation, and plant P&L with live preview and PDF/Excel export.',
  audience: 'Plant managers, production planners, and cost accountants.',
  sections: [
    {
      title: 'Production documents and GL integration',
      body: 'Operational reports read directly from production orders, issues, logs, and receipts; WIP and plant P&L reports also reconcile against the general ledger.',
    },
  ],
  actions: [
    {
      anchor: 'production-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists all manufacturing and plant costing reports.',
    },
    {
      anchor: 'production-reports.filters',
      label: 'Report filters',
      does: 'Filter by company, order status, source, output role, cost dimension, and date range.',
    },
    {
      anchor: 'production-reports.preview',
      label: 'Report preview',
      does: 'Displays live production metrics, tables, and charts.',
    },
    {
      anchor: 'production-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Opens the print-ready PDF or downloads the Excel workbook.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-production-report',
      title: 'Run a production report',
      steps: [
        {
          anchor: 'production-reports.catalogue',
          title: 'Choose a report',
          text: 'Select a manufacturing or plant costing report from the catalogue.',
          act: [{ anchor: 'production-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'production-reports.filters',
          title: 'Set filters',
          text: 'Choose company, date window, and any status or dimension filters.',
        },
        {
          anchor: 'production-reports.preview',
          title: 'Review output',
          text: 'Check totals and variances on screen.',
        },
        {
          anchor: 'production-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Production Reports',
      caption: 'Production and plant costing report catalogue.',
    },
  ],
  mask: ['production-reports.preview'],
  related: ['inventory-reports', 'sales-reports'],
})
