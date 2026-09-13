'use client'

import ReportHub from '@/components/reports/ReportHub'
import { accountingReportApi } from './utils/accountingReportApi'
import AccountMovementTab from './explorer/components/AccountMovementTab'

/**
 * The single Accounting Reports hub. Replaces the two menu items that preceded it —
 * "Financial Reports" (this page's drill-down explorer, now one catalogue entry) and
 * "Payables Reports" (whose four tabs are now real catalogue reports with working PDF
 * and Excel exports).
 *
 * Everything the hub renders comes from the backend registry
 * (`accounting/reports/catalogue/registry.py`), so a new report never touches this file.
 */

/**
 * The account-movement drill-down is an explorer, not an exportable report: the user
 * clicks from a balance into its children, then into journal lines, then into a voucher.
 * It renders its own component rather than the generic filters + preview, exactly as
 * inventory-reports does for its three explorers.
 *
 * It reads the company from the URL, which is the same place `ReportHub` writes it, so
 * the two stay in step without the explorer needing the hub's props.
 */
const AccountMovementExplorer = ({ can }) => (
  <AccountMovementTab uiPermissions={{ canExport: Boolean(can?.export) }} />
)

const INTERACTIVE_GROUP = {
  key: 'interactive',
  label: 'Interactive Explorers',
  description: 'Drill-down views for investigating a balance line by line, down to the voucher.',
  icon: 'solar:magnifer-broken',
  reports: [
    {
      slug: 'explorer-account-movement',
      title: 'Account Movement Explorer',
      subtitle: 'Balance → sub-accounts → journal lines → voucher',
      description:
        'Open any account and walk down its children to the postings behind a balance, then '
        + 'into the voucher itself. Use the General Ledger report when you want the same '
        + 'detail as a document.',
      icon: 'solar:magnifer-zoom-in-broken',
      interactive: AccountMovementExplorer,
    },
  ],
}

const AccountingReportsPage = () => (
  <ReportHub
    reportApi={accountingReportApi}
    featureName="accounting-reports"
    title="Accounting Reports"
    subName="Accounting"
    interactiveGroup={INTERACTIVE_GROUP}
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Every figure is derived live from the general ledger."
  />
)

export default AccountingReportsPage
