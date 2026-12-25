import { defineGuide } from '../../schema.js'

/**
 * Inventory Reports — src/app/(admin)/inventory-management/inventory-reports/ (ReportHubPage)
 */
export default defineGuide({
  key: 'inventory-reports',
  version: 1,
  updated: '2026-12-06',
  module: 'Inventory Management',
  title: 'Inventory Reports',
  route: '/inventory-management/inventory-reports',
  summary:
    'Stock summary, valuation, ageing, ABC analysis, turnover, movement registers (GRN, issue, transfer, adjustment), plus interactive Stock Ledger, Valuation, and GL Reconciliation explorers.',
  audience: 'Warehouse managers, inventory controllers, and cost accountants.',
  sections: [
    {
      title: 'Catalogue reports and interactive explorers',
      body: 'Catalogue reports support on-screen preview plus PDF and Excel export. The three interactive explorers (**Stock Ledger**, **Valuation**, and **GL Reconciliation**) live in the **Interactive Explorers** group at the bottom of the catalogue for line-by-line investigation.',
    },
    {
      title: 'Project-scoped warehouses',
      body: 'Picking a project in the filter bar automatically narrows the warehouse dropdown to warehouses belonging to that project.',
    },
  ],
  actions: [
    {
      anchor: 'inventory-reports.catalogue',
      label: 'Report catalogue',
      does: 'Lists all inventory reports and the three interactive explorers. Click any card to open it.',
    },
    {
      anchor: 'inventory-reports.filters',
      label: 'Report filters',
      does: 'Filter by company, project, warehouse, category, item, status, and date range.',
    },
    {
      anchor: 'inventory-reports.preview',
      label: 'Report preview',
      does: 'Displays live stock balances, valuation rollups, charts, and movement registers.',
    },
    {
      anchor: 'inventory-reports.export',
      label: 'View PDF / Download Excel',
      does: 'Opens a formatted PDF or downloads an Excel workbook for any catalogue report.',
      permission: 'export',
    },
  ],
  flows: [
    {
      id: 'run-inventory-report',
      title: 'Run an inventory report',
      steps: [
        {
          anchor: 'inventory-reports.catalogue',
          title: 'Choose a report',
          text: 'Select a stock report or one of the interactive explorers.',
          act: [{ anchor: 'inventory-reports.catalogue', do: 'item' }],
        },
        {
          anchor: 'inventory-reports.filters',
          title: 'Narrow scope',
          text: 'Choose company, optional project/warehouse, item category, and date range.',
        },
        {
          anchor: 'inventory-reports.preview',
          title: 'Review figures',
          text: 'Inspect stock quantities, values, and charts on screen.',
        },
        {
          anchor: 'inventory-reports.export',
          title: 'Export',
          text: 'Click **View PDF** or **Download Excel**.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'catalogue',
      title: 'Inventory Reports',
      caption: 'Inventory report catalogue and interactive explorers.',
    },
  ],
  mask: ['inventory-reports.preview'],
  related: ['procurement-reports', 'accounting-reports'],
})
