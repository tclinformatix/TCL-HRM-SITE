'use client'

import ReportHub from '@/components/reports/ReportHub'
import { employeeReportApi } from './utils/employeeReportApi'

/**
 * Employee Reports hub.
 *
 * Headcount is derived from the dates on the employee record, because this schema keeps
 * no headcount table; the reports say who could not be placed on the timeline rather than
 * guessing. Profile completeness is derived from which sub-records exist, because there
 * is no completeness field — and bank details are shown as a payroll prerequisite rather
 * than a profile defect, so employees paid in cash are not permanently on an exception
 * list.
 */
const EmployeeReportsPage = () => (
  <ReportHub
    reportApi={employeeReportApi}
    featureName="employee-reports"
    guideId="employee-reports"
    title="Employee Reports"
    subName="Employees"
    companyNameKey="name"
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Each report states what it could not determine — undated joiners, employees with no reporting line — rather than leaving the gap to be read as a zero."
  />
)

export default EmployeeReportsPage
