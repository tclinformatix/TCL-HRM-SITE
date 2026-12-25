import { defineGuide } from '../../schema.js'

/**
 * Sales Reports — src/app/(admin)/sales-management/sales-reports/ (ReportHubPage)
 */
export default defineGuide({
  key: 'sales-reports',
  version: 1,
  updated: '2026-12-06',
  module: 'Sales Management',
  title: 'Sales Reports',
  route: '/sales-management/sales-reports',
  summary:
    'Order-to-cash reporting covering sales registers, customer revenue, deliveries, returns, credit/debit notes, and receivables with live preview and PDF/Excel export.',
  audience: 'Sales managers, billing officers, and finance teams.',
  sections: [
    {
      title: 'Live order-to-cash figures',
      body: 'Every sales report compiles live figures from posted orders, deliveries, invoices, returns, and notes for the selected company and date window.',
    },
  ],
  actions: [
    {
      anchor: 'sales-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists all sales and receivables reports grouped by topic.',
    },
    {
      anchor: 'sales-reports.filters',
      label: 'Report filters',
      does: 'Filter by company, customer, document kind, status, dimension grouping, and date range.',
    },
    {
      anchor: 'sales-reports.preview',
      label: 'Report preview',
      does: 'Renders the live report sections, totals, and charts.',
    },
    {
      anchor: 'sales-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Opens the PDF preview or downloads the Excel workbook.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-sales-report',
      title: 'Run a sales report',
      steps: [
        {
          anchor: 'sales-reports.catalogue',
          title: 'Pick a report',
          text: 'Select a sales or receivables report from the catalogue.',
          act: [{ anchor: 'sales-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'sales-reports.filters',
          title: 'Set filters',
          text: 'Choose company, date range, and optional customer or status filters.',
        },
        {
          anchor: 'sales-reports.preview',
          title: 'Inspect preview',
          text: 'Review the live numbers on screen.',
        },
        {
          anchor: 'sales-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Sales Reports',
      caption: 'Sales and receivables report catalogue.',
    },
  ],
  mask: ['sales-reports.preview'],
  related: ['accounting-reports', 'production-reports'],
})
