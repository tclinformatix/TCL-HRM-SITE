'use client'

import ReportHub from '@/components/reports/ReportHub'
import { attendanceReportApi } from './utils/attendanceReportApi'

/**
 * Attendance Reports hub.
 *
 * The catalogue, every filter panel and every preview render from the backend registry
 * at `attendance/reports/catalogue/registry.py`, and the on-screen numbers come from the
 * same `build()` the PDF and Excel exports use — so a preview cannot disagree with the
 * document printed from it.
 *
 * The attendance rate here is `attendance.metrics.attendance_rate`, the codebase's one
 * definition, and the same one the HR Analytics tab shows. Before that module existed the
 * screen and the export of the same employee and month used different formulas.
 */
const AttendanceReportsPage = () => (
  <ReportHub
    guideId="attendance-reports"
    reportApi={attendanceReportApi}
    featureName="attendance-reports"
    title="Attendance Reports"
    subName="Attendance"
    companyNameKey="name"
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Working days exclude holidays, weekly offs and days with no shift assigned, and every report says how much of the period was actually recorded."
  />
)

export default AttendanceReportsPage
