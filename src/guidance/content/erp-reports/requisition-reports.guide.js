import { defineGuide } from '../../schema.js'

/**
 * Requisition Reports — src/app/(admin)/requisition-management/requisition-reports/ (ReportHubPage)
 */
export default defineGuide({
  key: 'requisition-reports',
  version: 1,
  updated: '2026-12-06',
  module: 'Requisition Management',
  title: 'Requisition Reports',
  route: '/requisition-management/requisition-reports',
  summary:
    'Site and central requisition registers, fulfillment status, and demand summaries with cascading project filters and live PDF/Excel export.',
  audience: 'Site engineers, storekeepers, and procurement planners.',
  sections: [
    {
      title: 'Cascading project filters',
      body: 'Choose a company first, then pick a project to automatically narrow cost center and work division filter lists to that project.',
    },
  ],
  actions: [
    {
      anchor: 'requisition-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists all requisition reports grouped by category. Click any report to open it.',
    },
    {
      anchor: 'requisition-reports.filters',
      label: 'Report filters',
      does: 'Filter by company, project, cost center, status, and date range.',
    },
    {
      anchor: 'requisition-reports.preview',
      label: 'Report preview',
      does: 'Shows live paginated requisition summaries and line-level tables.',
    },
    {
      anchor: 'requisition-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Exports the active report with your chosen filters as PDF or Excel.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-requisition-report',
      title: 'Run a requisition report',
      steps: [
        {
          anchor: 'requisition-reports.catalogue',
          title: 'Select a report',
          text: 'Click any card in the catalogue.',
          act: [{ anchor: 'requisition-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'requisition-reports.filters',
          title: 'Set filters',
          text: 'Choose the company and optionally narrow by project, cost center, or date range.',
        },
        {
          anchor: 'requisition-reports.preview',
          title: 'Inspect results',
          text: 'Review totals and details on screen.',
        },
        {
          anchor: 'requisition-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Requisition Reports',
      caption: 'Requisition reporting catalogue.',
    },
  ],
  mask: ['requisition-reports.preview'],
  related: ['procurement-reports'],
})
