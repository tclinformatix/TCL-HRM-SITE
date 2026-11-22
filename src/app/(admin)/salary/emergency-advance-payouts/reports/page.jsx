'use client'

import ReportHub from '@/components/reports/ReportHub'
import { advanceReportApi } from '../../salary-advance-reports/utils/advanceReportApi'

const EMERGENCY_REPORT_SLUG = 'emergency-payout-register'

/**
 * Emergency Advance & Early Payouts reports. The register lives in the salary advance report
 * catalogue; this page shows only it, behind the emergency module's own permission, so people
 * who work emergency records can report on them without the whole advance report hub.
 */
const EmergencyPayoutReportsPage = () => (
  <ReportHub
    reportApi={advanceReportApi}
    featureName="emergency-advance-payout"
    exportAction="view"
    title="Emergency Payout Reports"
    subName="Emergency Advance & Early Payouts"
    companyNameKey="name"
    reportFilter={(report) => report.slug === EMERGENCY_REPORT_SLUG}
    catalogueBlurb="Filter by status, route, pay period, employee or department and a date range, review on screen, then open the PDF or download the Excel workbook."
  />
)

export default EmergencyPayoutReportsPage
