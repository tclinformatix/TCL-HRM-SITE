import { defineGuide } from '../../schema.js'

/**
 * Accounting Reports — src/app/(admin)/accounting/accounting-reports/ (ReportHubPage)
 */
export default defineGuide({
  key: 'accounting-reports',
  version: 1,
  updated: '2026-12-06',
  module: 'Accounting',
  title: 'Accounting Reports',
  route: '/accounting/accounting-reports',
  summary:
    'Financial statements, general ledger, trial balance, payables ageing, VAT/AIT schedules, and the interactive Account Movement Explorer — all derived live from the general ledger.',
  audience: 'Accountants, finance managers, and auditors.',
  sections: [
    {
      title: 'Exportable statements and interactive explorer',
      body: 'Catalogue reports provide live previews with print-ready PDF and formula-wired Excel exports. Use the **Account Movement Explorer** at the bottom of the catalogue to walk interactively from a parent balance down through sub-accounts and journal lines into individual vouchers.',
    },
  ],
  actions: [
    {
      anchor: 'accounting-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists all accounting statements, payables reports, tax schedules, and the interactive Account Movement Explorer.',
    },
    {
      anchor: 'accounting-reports.filters',
      label: 'Report filters',
      does: 'Select company, date range, accounts, cost centers, or counterparty filters.',
    },
    {
      anchor: 'accounting-reports.preview',
      label: 'Report preview',
      does: 'Displays live general ledger balances, movements, and financial schedules.',
    },
    {
      anchor: 'accounting-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Opens a formatted PDF or downloads an Excel workbook for any catalogue report.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-accounting-report',
      title: 'Run a financial statement or ledger report',
      steps: [
        {
          anchor: 'accounting-reports.catalogue',
          title: 'Choose a report',
          text: 'Select Trial Balance, General Ledger, Balance Sheet, Income Statement, or a Payables report.',
          act: [{ anchor: 'accounting-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'accounting-reports.filters',
          title: 'Set reporting period',
          text: 'Choose company and date range or account filters.',
        },
        {
          anchor: 'accounting-reports.preview',
          title: 'Review figures',
          text: 'Inspect live GL-derived totals on screen.',
        },
        {
          anchor: 'accounting-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Accounting Reports',
      caption: 'Financial statements, payables schedules, and Account Movement Explorer.',
    },
  ],
  mask: ['accounting-reports.preview'],
  related: ['project-financial-reports', 'inventory-reports'],
})
