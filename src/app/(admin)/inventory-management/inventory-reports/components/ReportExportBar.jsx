'use client'

// Promoted to the shared reports hub — see @/components/reports/ReportExportBar.
// This adapter injects inventory's report API so existing callers (page.jsx)
// keep the same props (no `reportApi` prop needed here).
import SharedReportExportBar from '@/components/reports/ReportExportBar'
import { inventoryReportApi } from '../utils/inventoryReportApi'

const ReportExportBar = (props) => <SharedReportExportBar {...props} reportApi={inventoryReportApi} />

export default ReportExportBar
