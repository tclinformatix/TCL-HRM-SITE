'use client'

import ReportHub from '@/components/reports/ReportHub'
import { payrollReportApi } from './utils/payrollReportApi'

/**
 * Payroll Reports hub.
 *
 * Replaces the hand-rolled reportlab/openpyxl exports on `PayrollRunExportUtils`, which
 * built each PDF and each Excel from two separate layouts of the same figures and sent
 * every document straight to the browser as an attachment. Here the catalogue, every
 * filter panel and every preview are rendered from the backend registry at
 * `service_payroll/reports/catalogue/registry.py`, and the on-screen numbers come from the
 * same `build()` the PDF and Excel exports use — so a preview can never disagree with the
 * document a manager prints from it, and every report renders before it is downloaded.
 */
const PayrollReportsPage = () => (
  <ReportHub
    reportApi={payrollReportApi}
    featureName="payroll-reports"
    title="Payroll Reports"
    subName="Payroll Management"
    companyNameKey="name"
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Deduction columns appear in the order payroll applies them, so a report reconciles against the record sheet it came from."
  />
)

export default PayrollReportsPage
