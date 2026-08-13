'use client'

import ReportHub from '@/components/reports/ReportHub'
import { loanReportApi } from './utils/loanReportApi'

/**
 * Loan Reports hub.
 *
 * Replaces the previous hand-rolled page (client-side CSV, Chart.js, inline
 * fetch, Alert-based errors) with the shared section-spec hub: the catalogue,
 * every filter panel and every preview are rendered from the backend registry
 * at `service_payroll/reports/catalogue/registry.py`, and the on-screen numbers
 * come from the same `build()` the PDF and Excel exports use — so a preview can
 * never disagree with the document a manager prints from it.
 */
const LoanReportsPage = () => (
  <ReportHub
    reportApi={loanReportApi}
    featureName="loan-reports"
    title="Loan Reports"
    subName="Loan Management"
    companyNameKey="name"
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Every figure is scoped to the borrower's employing company."
  />
)

export default LoanReportsPage
