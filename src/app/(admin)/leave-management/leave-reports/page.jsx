'use client'

import ReportHub from '@/components/reports/ReportHub'
import { leaveReportApi } from './utils/leaveReportApi'

/**
 * Leave Reports hub.
 *
 * Balances come from `EmployeeLeaveBalance.get_available_balance()` rather than being
 * recomputed — the rule differs for earned, special and standard leave, and applying the
 * standard one to all three would overstate every earned-leave balance by a full year's
 * entitlement. Liability is valued at the same per-day rate an approved encashment is
 * actually paid at.
 */
const LeaveReportsPage = () => (
  <ReportHub
    reportApi={leaveReportApi}
    featureName="leave-reports"
    guideId="leave-reports"
    title="Leave Reports"
    subName="Leave Management"
    companyNameKey="name"
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. A leave request is listed when its dates overlap the period, so the leave somebody is on right now is never missing from a register."
  />
)

export default LeaveReportsPage
