import { defineGuide } from '../../schema.js'

/**
 * Project Reports — src/app/(admin)/project-management/project-reports/ (ReportHubPage)
 */
export default defineGuide({
  key: 'project-reports',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Project Reports',
  route: '/project-management/project-reports',
  summary:
    'Operational project reporting covering requisitions, material issues, consumption, work breakdown rollups, and site progress. Pick a report, set filters, review live on screen, and export PDF or Excel.',
  audience: 'Project managers, site engineers, and operations leads.',
  sections: [
    {
      title: 'Operational vs. financial project reports',
      body: 'This hub covers operational site and work-breakdown reports. Financial statements (P&L, cost ledger, budget variance, WIP, billing, and margin) live separately under **Project Financial Reports** behind their own permission grant.',
    },
    {
      title: 'Hierarchical rollups',
      body: 'Reports grouped by work breakdown or project work roll totals up at every level. Selecting a parent node includes its entire branch.',
    },
  ],
  actions: [
    {
      anchor: 'project-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists operational project reports grouped by topic. Click any card to configure filters and preview.',
    },
    {
      anchor: 'project-reports.filters',
      label: 'Report filters',
      does: 'Select company first, then narrow by project, work breakdown, date range, or status.',
    },
    {
      anchor: 'project-reports.preview',
      label: 'Report preview',
      does: 'Displays the live report tables, charts, and summary totals matching the active filters.',
    },
    {
      anchor: 'project-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Opens a formatted PDF preview or downloads an Excel workbook with the exact preview filters.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-project-report',
      title: 'Run an operational project report',
      steps: [
        {
          anchor: 'project-reports.catalogue',
          title: 'Choose a report',
          text: 'Click any operational project report card.',
          act: [{ anchor: 'project-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'project-reports.filters',
          title: 'Filter by company and project',
          text: 'Choose the company and any required project or date filters.',
        },
        {
          anchor: 'project-reports.preview',
          title: 'Review on screen',
          text: 'Inspect totals, tables, and hierarchical rollups.',
        },
        {
          anchor: 'project-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Project Reports',
      caption: 'Operational project report catalogue.',
    },
  ],
  mask: ['project-reports.preview'],
  related: ['project-financial-reports'],
})
