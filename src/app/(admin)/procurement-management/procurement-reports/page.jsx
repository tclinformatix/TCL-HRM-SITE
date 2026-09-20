'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import ReportCatalogue from '@/components/reports/ReportCatalogue'
import ReportFilterPanel from '@/components/reports/ReportFilterPanel'
import ReportPreview from '@/components/reports/ReportPreview'
import ReportExportBar from '@/components/reports/ReportExportBar'
import { procurementReportApi } from './utils/procurementReportApi'

const defaultFilterValues = (report) => {
  const values = {}
  ;(report?.filters || []).forEach((filter) => {
    if (filter.default !== undefined) values[filter.key] = filter.default
  })
  return values
}

const ProcurementReportsPage = () => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const patchUrl = useUrlFilter()
  const { can, loading: permissionsLoading } = useModulePermissions('procurement-reports', ['view', 'export'])

  const [apiError, setApiError] = useState(null)
  const [initLoading, setInitLoading] = useState(true)
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState(searchParams.get('company') || '')
  const [groups, setGroups] = useState([])
  const [filterOptions, setFilterOptions] = useState({})

  const [filterValues, setFilterValues] = useState({})
  const [preview, setPreview] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [detailPage, setDetailPage] = useState(1)

  // ── bootstrap: catalogue + companies ──────────────────────────────────────
  useEffect(() => {
    ;(async () => {
      try {
        const [catalogue, companyList] = await Promise.all([
          procurementReportApi.getCatalogue(),
          procurementReportApi.getCompanies(),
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

  // ── filter option sources follow the selected company, and the dependent
  // cost-center list additionally follows the selected project ──────────────
  useEffect(() => {
    if (!company) return
    ;(async () => {
      try {
        setFilterOptions(await procurementReportApi.getFilterOptions(company, { project: filterValues.project }))
      } catch (err) {
        showToast(err.message || 'Failed to load report filter options.', 'danger')
      }
    })()
  }, [company, filterValues.project])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  // The open report is identified by `?report=<slug>` so the URL is shareable and
  // the browser back button steps catalogue → report → wherever the user came
  // from. `activeReport` is derived from that param rather than stored.
  const reportSlug = searchParams.get('report') || ''
  const activeReport = reportSlug
    ? (groups.flatMap((group) => group.reports || []).find((report) => report.slug === reportSlug) || null)
    : null

  const handleCompanyChange = (id) => {
    setCompany(id)
    patchUrl({ company: id })
    setDetailPage(1)
  }

  const navigateReport = (slug) => {
    const params = new URLSearchParams(searchParams.toString())
    if (slug) params.set('report', slug)
    else params.delete('report')
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const openReport = (report) => navigateReport(report.slug)

  const closeReport = () => navigateReport('')

  // Per-report state is reset whenever the URL points at a different report
  // (opening one, closing one, or a back/forward step between two).
  useEffect(() => {
    if (!activeReport) {
      setPreview(null)
      setPreviewError('')
      return
    }
    setFilterValues(defaultFilterValues(activeReport))
    setPreview(null)
    setPreviewError('')
    setDetailPage(1)
  }, [activeReport?.slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleFilterChange = (key, value) => {
    setFilterValues((current) => ({ ...current, [key]: value }))
    setDetailPage(1)
  }

  // ── preview load ───────────────────────────────────────────────────────────
  const loadPreview = useCallback(async () => {
    if (!activeReport || !company) return
    // A report that can't run without a filter (e.g. the R/A statement needs a vendor) waits
    // for it instead of calling the backend just to be refused.
    const missing = (activeReport.filters || []).find((filter) => filter.required && !filterValues[filter.key])
    if (missing) {
      setPreview(null)
      setPreviewError(`Pick a ${missing.label.toLowerCase()} to build this report.`)
      return
    }
    setPreviewLoading(true)
    setPreviewError('')
    try {
      setPreview(await procurementReportApi.getPreview(
        activeReport.slug, company, filterValues, detailPage, 25))
    } catch (err) {
      setPreview(null)
      setPreviewError(err.message || 'Failed to load the report.')
    } finally {
      setPreviewLoading(false)
    }
  }, [activeReport, company, filterValues, detailPage])

  useEffect(() => { loadPreview() }, [loadPreview])

  return (
    <PageAccessGuard featureName="procurement-reports" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Procurement Management"
        title="Procurement Reports"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <PageTitle title="Procurement Reports" />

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
                <ReportCatalogue groups={groups} onSelect={openReport} />
              </>
            ) : (
              <>
                <DetailsPageHeader
                  actions={[]}
                  title={activeReport.title}
                  subTitle={activeReport.description}
                  onBack={closeReport}
                  extraActions={(
                    <ReportExportBar
                      report={activeReport}
                      companyId={company}
                      filters={filterValues}
                      disabled={!company || previewLoading}
                      canExport={Boolean(can?.export)}
                      reportApi={procurementReportApi}
                    />
                  )}
                />

                <ReportFilterPanel
                  report={activeReport}
                  companyId={company}
                  companyOptions={companyOptions}
                  onCompanyChange={handleCompanyChange}
                  options={filterOptions}
                  values={filterValues}
                  onChange={handleFilterChange}
                  reportApi={procurementReportApi}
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
                    <ReportPreview preview={preview} onPageChange={setDetailPage} />
                  </div>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ProcurementReportsPage
