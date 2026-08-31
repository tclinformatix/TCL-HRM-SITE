'use client'

import ReportHub from '@/components/reports/ReportHub'
import { projectReportApi } from '../utils/projectReportApi'

/**
 * Project Reports hub — the operational half of the project reporting
 * catalogue: what was requisitioned, bought, issued, consumed and run on site,
 * plus the work breakdown and progress reports.
 *
 * The financial half (P&L, cost ledger, budget, WIP, billing, margin) lives at
 * `/project-management/project-financial-reports` behind its own grant. One
 * backend catalogue serves both pages and each report carries a `financial`
 * flag, so this page shows the reports `project-reports` actually covers rather
 * than listing cards the user would be refused at. The backend enforces the
 * same split at every endpoint — this filter decides what is *offered*, never
 * what is permitted.
 */
const ProjectReportsPage = () => (
  <ReportHub
    reportApi={projectReportApi}
    featureName="project-reports"
    title="Project Reports"
    subName="Project Management"
    reportFilter={(report) => !report.financial}
    catalogueBlurb={
      'Pick a report to set its filters, review it on screen, then open the PDF or '
      + 'download the Excel workbook. Reports that band by work breakdown or project '
      + 'work roll their totals up at every level, and selecting a parent node '
      + 'includes its whole branch.'
    }
  />
)

export default ProjectReportsPage
