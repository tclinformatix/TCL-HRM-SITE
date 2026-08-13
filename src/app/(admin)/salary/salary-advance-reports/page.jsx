'use client'

import ReportHub from '@/components/reports/ReportHub'
import { advanceReportApi } from './utils/advanceReportApi'

/** Salary Advance Reports hub — the loan hub's mirror, same shared component. */
const SalaryAdvanceReportsPage = () => (
  <ReportHub
    reportApi={advanceReportApi}
    featureName="salary-advance-reports"
    title="Salary Advance Reports"
    subName="Salary Advance"
    companyNameKey="name"
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook."
  />
)

export default SalaryAdvanceReportsPage
