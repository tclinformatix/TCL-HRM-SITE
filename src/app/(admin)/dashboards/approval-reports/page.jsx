'use client'

import ReportHub from '@/components/reports/ReportHub'
import { approvalReportApi } from './utils/approvalReportApi'

/**
 * Approval Reports hub.
 *
 * The Approval Center panel answers "what is waiting on me". This answers the management
 * question beside it: who the organisation is waiting on. Both read the same declarative
 * workflow registry and ask each approval model its own "can this person act now"
 * question, so a name on the workload report is somebody whose personal queue holds that
 * item today.
 */
const ApprovalReportsPage = () => (
  <ReportHub
    reportApi={approvalReportApi}
    featureName="approval-reports"
    title="Approval Reports"
    subName="Dashboards"
    companyNameKey="name"
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. One approval can be waiting on several people at once, so the per-approver figures add up to more than the pending total — both are shown."
  />
)

export default ApprovalReportsPage
