import { defineGuide } from '../../schema.js'

/**
 * Mess Fooding Management — src/app/(admin)/mess-fooding/mess-fooding-management/
 */
export default defineGuide({
  key: 'mess-fooding-management',
  version: 1,
  updated: '2026-12-01',
  module: 'Mess Fooding',
  title: 'Mess Fooding Management',
  route: '/mess-fooding/mess-fooding-management',
  summary:
    'Manage monthly mess fooding headers per location and pay period, compare disbursed budgets against payroll-due and payroll-collected amounts, and bulk submit or finalize headers.',
  audience: 'HR, Site Accounts, and Payroll administrators.',
  sections: [
    {
      title: 'Four numbers per header',
      body: 'Each row tracks **Disbursed** (cash budget credited to the mess), **Payroll Due** (employee meal collections scheduled for payroll deduction), **Payroll Collected** (what approved payroll runs actually withheld, with voucher status), and **Net Balance** (`Disbursed − Payroll Due`).',
    },
    {
      title: 'Pay-period totals and bulk workflow',
      body: 'Filter by a **Pay Period** to reveal the grand totals footer across all matching locations and unlock **Multi-Select**. In selection mode, you can **Bulk Submit** draft headers or **Bulk Finalize** submitted headers in one batch with per-header results.',
    },
  ],
  actions: [
    {
      anchor: 'mess-fooding-management.filters.company',
      label: 'Company filter',
      does: 'Selects the company whose mess fooding headers are displayed.',
    },
    {
      anchor: 'mess-fooding-management.filters.mess_fooding',
      label: 'Mess Fooding Location filter',
      does: 'Filters headers to a specific configured mess location.',
    },
    {
      anchor: 'mess-fooding-management.filters.pay_period',
      label: 'Pay Period filter',
      does: 'Filters headers to a single pay period, reveals period grand totals in the table footer, and enables Multi-Select.',
    },
    {
      anchor: 'mess-fooding-management.filters.status',
      label: 'Status filter',
      does: 'Filters headers by Draft, Submitted, or Finalized workflow status.',
    },
    {
      anchor: 'mess-fooding-management.filters.create',
      label: 'Create Mess Fooding Header',
      does: 'Opens the form to create a new location + pay period header and navigates straight to its details workspace.',
      permission: 'create',
    },
    {
      anchor: 'mess-fooding-management.filters.reset',
      label: 'Reset',
      does: 'Clears all active filter selections.',
    },
    {
      anchor: 'mess-fooding-management.list.multi_select',
      label: 'Multi-Select',
      does: 'Available once a Pay Period filter is active. Toggles checkboxes on eligible Draft and Submitted rows for Bulk Submit or Bulk Finalize.',
    },
    {
      anchor: 'mess-fooding-management.list',
      label: 'Mess fooding headers list',
      does: 'Shows location, pay period, status, Disbursed, Payroll Due, Payroll Collected (with voucher posting count), and Net Balance. Click any row to manage its disbursements and collection records.',
    },
    {
      anchor: 'mess-fooding-management.list.search',
      label: 'Search',
      does: 'Searches headers by location, pay period, or company.',
    },
    {
      anchor: 'mess-fooding-management.create.submit',
      label: 'Create Header',
      does: 'Validates the unique location and pay period pair and opens the newly created header.',
      permission: 'create',
    },
  ],
  flows: [
    {
      id: 'create-mess-fooding-header',
      title: 'Create a monthly mess fooding header',
      steps: [
        {
          anchor: 'mess-fooding-management.filters.create',
          title: 'Open the create modal',
          text: 'Click **Create** in the toolbar.',
          next: 'click',
        },
        {
          anchor: 'mess-fooding-management.create.submit',
          title: 'Choose location and pay period',
          text: 'Select the **Company**, **Mess Fooding Location**, and **Pay Period**, then click **Create Header**.',
          result: 'The Draft header is created and its details workspace opens so you can record disbursements and employee collections.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Mess Fooding Management',
      caption: 'Track disbursements, payroll dues, payroll collections, and net balances across all mess locations.',
    },
    {
      id: 'create',
      title: 'Create Mess Fooding Header',
      open: ['mess-fooding-management.filters.create'],
    },
  ],
  related: ['mess-fooding-management/detail', 'mess-fooding-config', 'payroll-run-management'],
})
