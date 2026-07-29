'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { inventoryReportApi } from './utils/inventoryReportApi'
import ReportCatalogue from './components/ReportCatalogue'
import ReportFilterPanel from './components/ReportFilterPanel'
import ReportPreview from './components/ReportPreview'
import ReportExportBar from './components/ReportExportBar'
import StockLedgerReport from './components/StockLedgerReport'
import ValuationReport from './components/ValuationReport'
import GLReconciliationReport from './components/GLReconciliationReport'

/**
 * The three pre-existing interactive views are kept as first-class catalogue
 * entries — they are explorers rather than exportable reports, so they render
 * their own component instead of the generic preview.
 */
const INTERACTIVE_GROUP = {
  key: 'interactive',
  label: 'Interactive Explorers',
  description: 'Drill-down views for investigating a balance or a movement line by line.',
  icon: 'solar:magnifer-broken',
  reports: [
    { slug: 'explorer-ledger', title: 'Stock Ledger Explorer', description: 'Filterable movement history with running balances.', icon: 'solar:clipboard-list-broken', interactive: StockLedgerReport },
    { slug: 'explorer-valuation', title: 'Valuation Explorer', description: 'On-hand value with status, category and warehouse rollups.', icon: 'solar:chart-square-broken', interactive: ValuationReport },
    { slug: 'explorer-gl-recon', title: 'GL Reconciliation Explorer', description: 'Subledger against the general ledger, with the variance.', icon: 'solar:wallet-money-broken', interactive: GLReconciliationReport },
  ],
}

const defaultFilterValues = (report) => {
  const values = {}
  ;(report?.filters || []).forEach((filter) => {
    if (filter.default !== undefined) values[filter.key] = filter.default
  })
  return values
}

const InventoryReportsPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { can, loading: permissionsLoading } = useModulePermissions('inventory-reports', ['view', 'export'])

  const [apiError, setApiError] = useState(null)
  const [initLoading, setInitLoading] = useState(true)
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState(searchParams.get('company') || '')
  const [groups, setGroups] = useState([])
  const [filterOptions, setFilterOptions] = useState({})

  const [activeReport, setActiveReport] = useState(null)
  const [filterValues, setFilterValues] = useState({})
  const [preview, setPreview] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')

  // ── bootstrap: catalogue + companies ──────────────────────────────────────
  useEffect(() => {
    ;(async () => {
      try {
        const [catalogue, companyList] = await Promise.all([
          inventoryReportApi.getCatalogue(),
          inventoryReportApi.getCompanies(),
        ])
        setGroups(catalogue?.groups || [])
        setCompanies(companyList)

        const urlCompany = searchParams.get('company')
        let target = urlCompany
        if (!target || !companyList.some((entry) => String(entry.id) === String(target))) {
          target = companyList[0]?.id != null ? String(companyList[0].id) : ''
        }
        if (target) {
          setCompany(target)
          if (!urlCompany) patchUrl({ company: target })
        }
      } catch (err) {
        if (err.status === 404 || err.status === 500) setApiError(err)
        else showToast(err.message || 'Failed to load the report catalogue.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── filter option sources follow the selected company ─────────────────────
  useEffect(() => {
    if (!company) return
    ;(async () => {
      try {
        setFilterOptions(await inventoryReportApi.getFilterOptions(company))
      } catch (err) {
        showToast(err.message || 'Failed to load report filter options.', 'danger')
      }
    })()
  }, [company])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const allGroups = useMemo(() => [...groups, INTERACTIVE_GROUP], [groups])

  const handleCompanyChange = (id) => {
    setCompany(id)
    patchUrl({ company: id })
  }

  const openReport = (report) => {
    setActiveReport(report)
    setFilterValues(defaultFilterValues(report))
    setPreview(null)
    setPreviewError('')
  }

  const closeReport = () => {
    setActiveReport(null)
    setPreview(null)
    setPreviewError('')
  }

  // ── preview load (generic reports only) ───────────────────────────────────
  const loadPreview = useCallback(async () => {
    if (!activeReport || activeReport.interactive || !company) return
    setPreviewLoading(true)
    setPreviewError('')
    try {
      setPreview(await inventoryReportApi.getPreview(activeReport.slug, company, filterValues))
    } catch (err) {
      setPreview(null)
      setPreviewError(err.message || 'Failed to load the report.')
    } finally {
      setPreviewLoading(false)
    }
  }, [activeReport, company, filterValues])

  useEffect(() => { loadPreview() }, [loadPreview])

  const Interactive = activeReport?.interactive

  return (
    <PageAccessGuard featureName="inventory-reports" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Inventory Reports"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <PageTitle title="Inventory Reports" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

        <Card>
          <CardBody className="p-3">
            {!activeReport ? (
              <>
                <div className="mb-3">
                  <h4 className="fw-bold text-dark mb-1" style={{ fontFamily: 'Outfit, sans-serif' }}>
                    Report Catalogue
                  </h4>
                  <p className="text-muted mb-0 fs-13">
                    Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook.
                  </p>
                </div>
                <ReportCatalogue groups={allGroups} onSelect={openReport} />
              </>
            ) : (
              <>
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <AppButton variant="light" onClick={closeReport}>
                      <IconifyIcon icon="solar:alt-arrow-left-broken" className="me-1" />
                      All Reports
                    </AppButton>
                    <div>
                      <div className="fw-bold text-dark fs-18" style={{ fontFamily: 'Outfit, sans-serif' }}>
                        {activeReport.title}
                      </div>
                      <div className="text-muted fs-13">{activeReport.description}</div>
                    </div>
                  </div>
                  {!Interactive && (
                    <ReportExportBar
                      report={activeReport}
                      companyId={company}
                      filters={filterValues}
                      disabled={!company || previewLoading}
                      canExport={Boolean(can?.export)}
                    />
                  )}
                </div>

                {Interactive ? (
                  <Interactive
                    companyId={company}
                    companyOptions={companyOptions}
                    onCompanyChange={handleCompanyChange}
                  />
                ) : (
                  <>
                    <ReportFilterPanel
                      report={activeReport}
                      companyId={company}
                      companyOptions={companyOptions}
                      onCompanyChange={handleCompanyChange}
                      options={filterOptions}
                      values={filterValues}
                      onChange={(key, value) => setFilterValues((current) => ({ ...current, [key]: value }))}
                    />

                    {!company ? (
                      <div className="text-center py-5 text-muted">Select a company to run this report.</div>
                    ) : previewError ? (
                      <div className="alert alert-danger d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18" />
                        {previewError}
                      </div>
                    ) : previewLoading && !preview ? (
                      <div className="text-center py-5 text-muted">
                        <div className="spinner-border spinner-border-sm me-2" /> Building the report…
                      </div>
                    ) : (
                      <div className={previewLoading ? 'opacity-50' : ''}>
                        <ReportPreview preview={preview} />
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default InventoryReportsPage
