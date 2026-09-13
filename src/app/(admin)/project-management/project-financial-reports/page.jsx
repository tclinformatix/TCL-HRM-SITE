'use client'

import ReportHub from '@/components/reports/ReportHub'
import { projectReportApi } from '../utils/projectReportApi'

/**
 * Project Financial Reports hub — the money half of the project reporting
 * catalogue: profit and loss, the cost ledger behind it, investment and
 * funding, billing and revenue recognition, WIP, retention, cash flow, budget
 * consumption and variance, commitments, the EVM forecast and the portfolio
 * ranking.
 *
 * Split from `/project-management/project-reports` because a work-breakdown
 * register and a project P&L are not the same disclosure: finance can hold this
 * grant without every site user getting it, and site staff can hold the
 * operational one without seeing margin. Both pages read the same backend
 * catalogue and are gated separately at every endpoint.
 */
const ProjectFinancialReportsPage = () => (
  <ReportHub
    reportApi={projectReportApi}
    featureName="project-financial-reports"
    title="Project Financial Reports"
    subName="Project Management"
    reportFilter={(report) => Boolean(report.financial)}
    catalogueBlurb={
      'Pick a report to set its filters, review it on screen, then open the PDF or '
      + 'download the Excel workbook. Cost is read from the general ledger through '
      + 'the project’s cost centers, so the P&L, the cost ledger and the cost '
      + 'summary tie out to each other and to the trial balance.'
    }
  />
)

export default ProjectFinancialReportsPage
