'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import { subAnchor } from '@/guidance/anchor'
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

/**
 * ReportHub — the whole catalogue → filters → preview → export flow for any
 * module served by the section-spec report engine.
 *
 * The four ERP hub pages each carry their own copy of this; they predate the
 * shared component and are left alone deliberately — changing four working
 * pages to prove a refactor is risk with no user-visible payoff. New hubs use
 * this, so the HRM pages are a dozen lines each.
 *
 * Everything the hub renders comes from the backend registry (`catalogue/list/`)
 * and its filter sources (`catalogue/utils/`), so adding a report never touches
 * this file.
 */
const defaultFilterValues = (report) => {
  const values = {}
  ;(report?.filters || []).forEach((filter) => {
    if (filter.default !== undefined) values[filter.key] = filter.default
  })
  return values
}

const ReportHub = ({
  reportApi,
  featureName,
  title,
  subName,
  guideId, // page-guide anchors: <guideId>.catalogue, .filters, .export, .preview (src/guidance/anchor.js)
  catalogueBlurb = 'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook.',
  // ERP's catalogue names the company `company_name`; HRM's Company model calls
  // it `name`. The hub takes the key rather than either service inventing a
  // duplicate field to satisfy the other.
  companyNameKey = 'company_name',
  // Filter keys whose value changes the *options* of other filters, so the
  // option sources are re-fetched when one of them moves.
  dependentFilterKeys = [],
  // An extra catalogue group whose reports render their own component instead of
  // the generic filters + preview + export flow. Each of its reports carries an
  // `interactive` component alongside the usual `slug`/`title`/`description`, and
  // receives `{ companyId, companyOptions, onCompanyChange, can }`. Used for
  // drill-down explorers that predate the section-spec engine and are genuinely
  // interactive rather than exportable — see the accounting reports hub. Omitting
  // it leaves every existing hub behaving exactly as before.
  interactiveGroup = null,
  // Optional predicate deciding which catalogue reports this hub shows. Used
  // when one backend catalogue serves two pages behind two different grants —
  // project_management splits its operational registers from its financial
  // statements that way, so each page shows only what its own feature covers
  // rather than listing cards the user will be refused at. Groups left empty by
  // the filter are dropped by ReportCatalogue. Omitting it shows everything,
  // which is what every existing hub does.
  reportFilter = null,
  // The action that unlocks PDF / Excel. `export` everywhere, except a page whose module has
  // no export action and lets anyone who may view it download (Emergency Payouts).
  exportAction = 'export',
}) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const patchUrl = useUrlFilter()
  const permissionActions = useMemo(
    () => (exportAction && exportAction !== 'view' ? ['view', exportAction] : ['view']),
    [exportAction],
  )
  const { can, loading: permissionsLoading } = useModulePermissions(featureName, permissionActions)

  const [apiError, setApiError] = useState(null)
  const [initLoading, setInitLoading] = useState(true)
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState(
    searchParams.get('company') || searchParams.get('company_id') || '',
  )
  const [groups, setGroups] = useState([])
  const [filterOptions, setFilterOptions] = useState({})

  const [filterValues, setFilterValues] = useState({})
  const [preview, setPreview] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [detailPage, setDetailPage] = useState(1)
  const previewRequestRef = useRef(0)

  // ── bootstrap: catalogue + companies ──────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [catalogue, companyList] = await Promise.all([
          reportApi.getCatalogue(),
          reportApi.getCompanies(),
        ])
        if (cancelled) return
        setGroups(catalogue?.groups || [])
        setCompanies(companyList)

        const urlCompany = searchParams.get('company') || searchParams.get('company_id')
        let target = urlCompany
        if (!target || !companyList.some((entry) => String(entry.id) === String(target))) {
          target = companyList[0]?.id != null ? String(companyList[0].id) : ''
        }
        if (target) {
          setCompany(target)
          if (!urlCompany) patchUrl({ company: target })
        }
      } catch (err) {
        if (cancelled) return
        if (err.status === 404 || err.status === 500) setApiError(err)
        else showToast(err.message || 'Failed to load the report catalogue.', 'danger')
      } finally {
        if (!cancelled) setInitLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── filter option sources follow the selected company ─────────────────────
  const dependentSignature = dependentFilterKeys.map((key) => filterValues[key] ?? '').join('|')

  useEffect(() => {
    if (!company) return
    let cancelled = false
    ;(async () => {
      try {
        const params = {}
        dependentFilterKeys.forEach((key) => { params[key] = filterValues[key] })
        const opts = await reportApi.getFilterOptions(company, params)
        if (!cancelled) setFilterOptions(opts)
      } catch (err) {
        if (!cancelled) showToast(err.message || 'Failed to load report filter options.', 'danger')
      }
    })()
    return () => { cancelled = true }
  }, [company, dependentSignature]) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useOpt(companies, 'id', companyNameKey)

  const allGroups = useMemo(() => {
    const combined = interactiveGroup ? [...groups, interactiveGroup] : groups
    if (!reportFilter) return combined
    return combined.map((group) => ({
      ...group,
      reports: (group.reports || []).filter(reportFilter),
    }))
  }, [groups, interactiveGroup, reportFilter])

  // The open report is identified by `?report=<slug>` so the URL is shareable and
  // the browser back button steps catalogue → report → wherever the user came
  // from. `activeReport` is derived from that param rather than stored, so
  // navigation (back/forward, deep links) is the single source of truth.
  const reportSlug = searchParams.get('report') || ''

  const activeReport = useMemo(() => {
    if (!reportSlug) return null
    for (const group of allGroups) {
      const hit = (group.reports || []).find((report) => report.slug === reportSlug)
      if (hit) return hit
    }
    return null
  }, [reportSlug, allGroups])

  const handleCompanyChange = (id) => {
    previewRequestRef.current += 1
    setCompany(id)
    patchUrl({ company: id })
    if (activeReport) {
      setFilterValues(defaultFilterValues(activeReport))
      setPreview(null)
      setPreviewError('')
    }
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

  // A report whose required filter has not been chosen yet would 400 on every
  // keystroke, so the preview waits rather than reporting an error the user
  // already knows about.
  const missingRequired = (activeReport?.filters || [])
    .filter((filter) => filter.required)
    .some((filter) => !filterValues[filter.key])

  // An interactive report renders its own component and fetches its own data, so
  // there is no section-spec preview to request and nothing to export from here.
  const Interactive = activeReport?.interactive || null

  // ── preview load ──────────────────────────────────────────────────────────
  const loadPreview = useCallback(async () => {
    if (!activeReport || activeReport.interactive || !company || missingRequired) {
      previewRequestRef.current += 1
      setPreviewLoading(false)
      return
    }
    const requestId = ++previewRequestRef.current
    setPreviewLoading(true)
    setPreviewError('')
    try {
      const data = await reportApi.getPreview(
        activeReport.slug, company, filterValues, detailPage, 25)
      if (previewRequestRef.current === requestId) {
        setPreview(data)
      }
    } catch (err) {
      if (previewRequestRef.current === requestId) {
        setPreview(null)
        setPreviewError(err.message || 'Failed to load the report.')
      }
    } finally {
      if (previewRequestRef.current === requestId) {
        setPreviewLoading(false)
      }
    }
  }, [activeReport, company, filterValues, detailPage, missingRequired]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadPreview()
    return () => { previewRequestRef.current += 1 }
  }, [loadPreview])

  const requiredPrompt = (activeReport?.filters || [])
    .filter((filter) => filter.required && !filterValues[filter.key])
    .map((filter) => filter.label)
    .join(' and ')

  return (
    <PageAccessGuard featureName={featureName} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName={subName}
        title={title}
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <PageTitle title={title} />

        <Card className="report-hub-card">
          <CardBody className="p-2 p-sm-3">
            {!activeReport ? (
              <>
                <div className="mb-3">
                  <h4 className="fw-bold text-body mb-1" style={{ fontFamily: 'Outfit, sans-serif' }}>
                    Report Catalogue
                  </h4>
                  <p className="text-muted mb-0 fs-13">{catalogueBlurb}</p>
                </div>
                <div {...subAnchor(guideId, 'catalogue')}>
                  <ReportCatalogue groups={allGroups} onSelect={openReport} />
                </div>
              </>
            ) : (
              <>
                <DetailsPageHeader
                  actions={[]}
                  title={activeReport.title}
                  subTitle={activeReport.description}
                  onBack={closeReport}
                  extraActions={!Interactive && (
                    <span className="d-inline-flex flex-wrap" {...subAnchor(guideId, 'export')}>
                    <ReportExportBar
                      report={activeReport}
                      companyId={company}
                      filters={filterValues}
                      disabled={!company || previewLoading || missingRequired}
                      canExport={Boolean(exportAction === 'export' ? can?.export : can?.[exportAction])}
                      reportApi={reportApi}
                    />
                    </span>
                  )}
                />

                {Interactive ? (
                  <Interactive
                    companyId={company}
                    companyOptions={companyOptions}
                    onCompanyChange={handleCompanyChange}
                    can={can}
                  />
                ) : (
                  <>
                    <div {...subAnchor(guideId, 'filters')}>
                    <ReportFilterPanel
                      report={activeReport}
                      companyId={company}
                      companyOptions={companyOptions}
                      onCompanyChange={handleCompanyChange}
                      options={filterOptions}
                      values={filterValues}
                      onChange={handleFilterChange}
                      reportApi={reportApi}
                    />
                    </div>

                    {!company ? (
                      <div className="text-center py-5 text-muted">Select a company to run this report.</div>
                    ) : missingRequired ? (
                      <div className="text-center py-5 text-muted">
                        Choose {requiredPrompt} to run this report.
                      </div>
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
                      <div className={previewLoading ? 'opacity-50' : ''} {...subAnchor(guideId, 'preview')}>
                        <ReportPreview preview={preview} onPageChange={setDetailPage} />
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

export default ReportHub
