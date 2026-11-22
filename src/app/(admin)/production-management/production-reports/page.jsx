'use client'

import ReportHub from '@/components/reports/ReportHub'
import { productionReportApi } from './utils/productionReportApi'

/**
 * The Production Reports hub. Everything it renders comes from the ERP registry
 * (`production/reports/catalogue/registry.py`), so a new report never touches this file.
 */
const ProductionReportsPage = () => (
  <ReportHub
    reportApi={productionReportApi}
    featureName="production-reports"
    title="Production Reports"
    subName="Production"
    catalogueBlurb="Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Figures come from production documents; the WIP and plant P&L reports also read the general ledger."
  />
)

export default ProductionReportsPage
