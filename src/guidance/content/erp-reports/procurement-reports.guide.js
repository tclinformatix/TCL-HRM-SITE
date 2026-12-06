import { defineGuide } from '../../schema.js'

/**
 * Procurement Reports — src/app/(admin)/procurement-management/procurement-reports/ (ReportHubPage)
 */
export default defineGuide({
  key: 'procurement-reports',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Procurement Reports',
  route: '/procurement-management/procurement-reports',
  summary:
    'Purchasing registers, supplier spend, RFQ/quotation turnaround, purchase order fulfillment, and vendor bill tracking with cascading project filters and PDF/Excel export.',
  audience: 'Procurement officers, buyers, and finance teams.',
  sections: [
    {
      title: 'Project-scoped cost centers',
      body: 'Selecting a project in the filter bar refreshes the cost center dropdown automatically so you can isolate procurement spend for a single site or cost center.',
    },
  ],
  actions: [
    {
      anchor: 'procurement-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists all procurement and purchasing reports. Click any report card to open it.',
    },
    {
      anchor: 'procurement-reports.filters',
      label: 'Report filters',
      does: 'Filter by company, project, cost center, supplier, status, and date range.',
    },
    {
      anchor: 'procurement-reports.preview',
      label: 'Report preview',
      does: 'Displays live summary cards, charts, and paginated purchasing tables.',
    },
    {
      anchor: 'procurement-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Opens a formatted PDF or downloads the Excel workbook.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-procurement-report',
      title: 'Run a procurement report',
      steps: [
        {
          anchor: 'procurement-reports.catalogue',
          title: 'Choose a report',
          text: 'Click any procurement report card.',
          act: [{ anchor: 'procurement-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'procurement-reports.filters',
          title: 'Apply filters',
          text: 'Pick company, date range, and optional project or supplier filters.',
        },
        {
          anchor: 'procurement-reports.preview',
          title: 'Review results',
          text: 'Verify totals and line items on screen.',
        },
        {
          anchor: 'procurement-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Procurement Reports',
      caption: 'Procurement and supplier spend report catalogue.',
    },
  ],
  mask: ['procurement-reports.preview'],
  related: ['requisition-reports', 'inventory-reports'],
})
