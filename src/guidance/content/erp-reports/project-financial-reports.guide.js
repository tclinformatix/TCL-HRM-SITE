import { defineGuide } from '../../schema.js'

/**
 * Project Financial Reports — src/app/(admin)/project-management/project-financial-reports/ (ReportHubPage)
 */
export default defineGuide({
  key: 'project-financial-reports',
  version: 1,
  updated: '2026-12-06',
  module: 'Project Management',
  title: 'Project Financial Reports',
  route: '/project-management/project-financial-reports',
  summary:
    'Financial statements for projects including P&L, project cost ledger, budget variance, WIP, billing, retention, cash flow, commitments, EVM forecasts, and portfolio rankings.',
  audience: 'Finance controllers, project accountants, and executives.',
  sections: [
    {
      title: 'Tied to the general ledger',
      body: 'Project costs are read directly from the general ledger via each project’s cost centers so the P&L, cost ledger, and cost summary tie out to each other and to the trial balance.',
    },
    {
      title: 'Separate financial disclosure',
      body: 'Financial reports are isolated from operational site registers behind the **Project Financial Reports** grant so margin and cash-flow figures stay restricted to authorized teams.',
    },
  ],
  actions: [
    {
      anchor: 'project-financial-reports.catalogue',
      label: 'Financial report catalogue',
      does: 'Lists project financial reports grouped by theme. Click any card to open its filters and preview.',
    },
    {
      anchor: 'project-financial-reports.filters',
      label: 'Report filters',
      does: 'Choose the company, project, period, cost type, or ledger basis to scope the statement.',
    },
    {
      anchor: 'project-financial-reports.preview',
      label: 'Report preview',
      does: 'Displays live GL-backed financial figures, charts, and drill-down tables.',
    },
    {
      anchor: 'project-financial-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Opens a print-ready PDF or downloads a formula-wired Excel workbook.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-project-financial-report',
      title: 'Run a project financial statement',
      steps: [
        {
          anchor: 'project-financial-reports.catalogue',
          title: 'Pick a financial report',
          text: 'Select P&L, Cost Ledger, Budget Variance, WIP, or Portfolio Ranking.',
          act: [{ anchor: 'project-financial-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'project-financial-reports.filters',
          title: 'Configure scope',
          text: 'Select the company, project, and reporting period.',
        },
        {
          anchor: 'project-financial-reports.preview',
          title: 'Verify totals',
          text: 'Review the live GL-reconciled figures on screen.',
        },
        {
          anchor: 'project-financial-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Project Financial Reports',
      caption: 'GL-backed project financial report catalogue.',
    },
  ],
  mask: ['project-financial-reports.preview'],
  related: ['project-reports', 'accounting-reports'],
})
