import { defineGuide } from '../../schema.js'

/**
 * Mess Fooding Management Details — src/app/(admin)/mess-fooding/mess-fooding-management/[id]/
 */
export default defineGuide({
  key: 'mess-fooding-management/detail',
  version: 1,
  updated: '2026-12-01',
  module: 'Mess Fooding',
  title: 'Mess Fooding Header Details',
  route: '/mess-fooding/mess-fooding-management/{mess-fooding-header}',
  entry: {
    row: 'mess-fooding-management.list',
    route: '/mess-fooding/mess-fooding-management',
  },
  summary:
    'Record mess cash disbursements and employee meal collections within an open pay period, export adjustment PDFs or Excel sheets, and advance the header from Draft through Submitted to Finalized.',
  audience: 'HR, Site Accounts, and Payroll administrators.',
  sections: [
    {
      title: 'Disbursement budget caps collections',
      body: 'Start by logging cash budgets under the **Disbursements** tab. Total **Collection Records** under a header cannot exceed its total disbursements, and every entry date must fall within the pay period window.',
    },
    {
      title: 'Workflow locking and payroll deduction',
      body: 'Edits, additions, bulk uploads, and deletions are only permitted while the header is **Draft** and its pay period is **OPEN**. Clicking **Submit** notifies finalizers (requires at least one collection entry); clicking **Finalize** locks the header so the next payroll run deducts the collected amounts.',
    },
  ],
  actions: [
    {
      anchor: 'mess-fooding-management/detail.header',
      label: 'Header & Workflow Actions',
      does: 'Shows location, pay period, company, status badge, and context-sensitive actions (**Submit**, **Finalize**, **Edit Record**, **Download PDF**, **Delete Record**, and **Record Audit History**).',
    },
    {
      anchor: 'mess-fooding-management/detail.kpis',
      label: 'Financial KPI strip',
      does: 'Displays live **Disbursed (Budget)**, **Payroll Due**, **Collected by Payroll**, and **Net Balance** figures for this header.',
    },
    {
      anchor: 'mess-fooding-management/detail.summary',
      label: 'Header & Pay Period Information',
      does: 'Summarizes the company, mess fooding location, pay period name, allowed date window, and pay period status.',
    },
    {
      anchor: 'mess-fooding-management/detail.tab.collections',
      label: 'Collection Records tab',
      does: 'Manage employee meal collection lines via line-by-line entry, Bulk Upload (Excel/CSV/JSON), Excel Export, inline Edit, Delete, and Audit History.',
    },
    {
      anchor: 'mess-fooding-management/detail.tab.disbursements',
      label: 'Disbursements tab',
      does: 'Record, update, audit, or remove dated cash disbursements that fund this location’s mess budget for the pay period.',
    },
    {
      anchor: 'mess-fooding-management/detail.edit.submit',
      label: 'Save Changes',
      does: 'Updates the Draft header’s mess fooding location or pay period.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Mess Fooding Header Details',
      caption: 'Financial KPIs, pay period context, collection records, disbursements, and Submit/Finalize workflow.',
    },
  ],
  related: ['mess-fooding-management', 'mess-fooding-config', 'payroll-run-management'],
})
