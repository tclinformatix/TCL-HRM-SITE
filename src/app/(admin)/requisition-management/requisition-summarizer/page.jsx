'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, Row, Col, Tabs, Tab, Spinner } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

import { summarizerApi } from './utils/summarizerApi'
import TopSheetTab from './components/TopSheetTab'
import DailySiteRequisitionsTab from './components/DailySiteRequisitionsTab'
import SummarizerAnalyticsSection from './components/analytics/SummarizerAnalyticsSection'

const RequisitionSummarizerPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const today = useMemo(() => new Date(), [])

  const defaultDate = useMemo(() => {
    const pad = (n) => String(n).padStart(2, '0')
    return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  }, [today])

  // --- Date state derived from URL ---
  const selectedDate = useMemo(() => {
    const urlDate = searchParams.get('date')
    if (urlDate) return urlDate

    // Backward-compatible fallback from legacy year/month/day params.
    const y = Number(searchParams.get('year'))
    const m = Number(searchParams.get('month'))
    const d = Number(searchParams.get('day'))
    if (y && m && d) {
      const pad = (n) => String(n).padStart(2, '0')
      return `${y}-${pad(m)}-${pad(d)}`
    }

    return defaultDate
  }, [searchParams, defaultDate])

  // --- Filtering & Lookup states ---
  const [companies, setCompanies] = useState([])
  const selectedCompanyId = useMemo(() => {
    return searchParams.get('company') || ''
  }, [searchParams])

  // --- UI state ---
  const [activeTab, setActiveTab] = useTabState('tab', 'top-sheet')

  const [loadingLookups, setLoadingLookups] = useState(false)

  // --- Permissions ---
  const {
    loading: tsPermLoading,
    hasPermission: hasTsPermission,
    isSuperUser: isTsSuper,
  } = usePagePermissions('top-sheet', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export', 'excel_export'])

  const {
    loading: dsPermLoading,
    hasPermission: hasDsPermission,
    isSuperUser: isDsSuper,
  } = usePagePermissions('daily-site-requisitions', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'export',
    'excel_export',
  ])

  const tsPermissions = useMemo(
    () => ({
      canView: hasTsPermission('view'),
      canCreate: hasTsPermission('create'),
      canUpdate: hasTsPermission('update'),
      canDelete: hasTsPermission('delete'),
      canAuditView: hasTsPermission('audit-view'),
      canAuditViewModel: hasTsPermission('audit-view-model'),
      canExport: hasTsPermission('export') || hasTsPermission('excel_export'),
      isSuperUser: isTsSuper,
    }),
    [hasTsPermission, isTsSuper],
  )

  const dsPermissions = useMemo(
    () => ({
      canView: hasDsPermission('view'),
      canCreate: hasDsPermission('create'),
      canUpdate: hasDsPermission('update'),
      canDelete: hasDsPermission('delete'),
      canAuditView: hasDsPermission('audit-view'),
      canAuditViewModel: hasDsPermission('audit-view-model'),
      canExport: hasDsPermission('export') || hasDsPermission('excel_export'),
      isSuperUser: isDsSuper,
    }),
    [hasDsPermission, isDsSuper],
  )

  const permissionsLoading = tsPermLoading || dsPermLoading

  // Each tab has its own feature, so a user may hold either one alone. Open the tab
  // they asked for when they can see it, otherwise the first one they can.
  const permittedTabs = useMemo(
    () => [tsPermissions.canView && 'top-sheet', dsPermissions.canView && 'daily-site-requisitions'].filter(Boolean),
    [tsPermissions.canView, dsPermissions.canView],
  )
  const visibleTab = permittedTabs.includes(activeTab) ? activeTab : permittedTabs[0]

  // Initialize date parameter in URL if not present
  useEffect(() => {
    if (!searchParams.get('date')) {
      patchUrl({ date: selectedDate })
    }
  }, [searchParams, selectedDate, patchUrl])

  // Active API date format (YYYY-MM-DD)
  const formattedDate = selectedDate

  // Fetch initial company and lookups
  useEffect(() => {
    const fetchCompanies = async () => {
      setLoadingLookups(true)
      try {
        const data = await summarizerApi.getSummaryHeaderUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        let targetCompanyId = searchParams.get('company')
        if (companyList.length > 0) {
          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = String(companyList[0].id)
          }
          if (searchParams.get('company') !== targetCompanyId) {
            patchUrl({ company: targetCompanyId })
          }
        }
      } catch (err) {
        showAlert('Failed to load companies dropdown', 'danger')
      } finally {
        setLoadingLookups(false)
      }
    }
    fetchCompanies()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Toast notification state
  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  // Format dropdown items for Searchable Dropdowns
  const companyDropdownOptions = useMemo(() => {
    return companies.map((c) => ({
      label: c.company_name,
      value: String(c.id),
    }))
  }, [companies])

  if (permissionsLoading) {
    return <LoadingComponent />
  }

  return (
    // Gate on the page's own menu feature, not a tab's: a user granted only Daily Site
    // Requisitions must still get in. Each tab below checks its own feature.
    <PageAccessGuard featureName="requisition-summarizer" requiredAction="view">
      <div className="container-fluid px-0 requisition-summarizer-page">
        <PageTitle title="Requisition Summarizer" />
        {/* --- Top Filter Control Bar --- */}
        <Card className="rs-card mb-3">
          <Card.Body className="p-3">
            <Row className="align-items-end g-3">
              <Col xs={12} md={5} lg={4}>
                {loadingLookups ? (
                  <div className="d-flex align-items-center gap-2 py-2">
                    <Spinner animation="border" size="sm" variant="primary" />
                    <small className="text-muted">Loading companies...</small>
                  </div>
                ) : (
                  <CompanyFilter
                    options={companyDropdownOptions}
                    value={selectedCompanyId}
                    onChange={(e) => patchUrl({ company: e.target.value })}
                    placeholder="Select company..."
                  />
                )}
              </Col>

              <Col xs={12} md={4} lg={3}>
                <UniversalDatePicker
                  label="Requisition Date"
                  value={selectedDate}
                  onChange={(e) => patchUrl({ date: e.target.value })}
                  max="9999-12-31"
                />
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {tsPermissions.canView && <SummarizerAnalyticsSection companyId={selectedCompanyId} date={formattedDate} />}

        {permittedTabs.length === 0 && (
          <Card className="rs-card">
            <Card.Body>
              <div className="rs-state-box">
                <div className="rs-state-icon-container">
                  <IconifyIcon icon="solar:lock-keyhole-minimalistic-bold-duotone" className="fs-36" />
                </div>
                <h5 className="rs-state-title">No tabs available</h5>
                <p className="rs-state-desc">
                  You can open the summarizer, but you don&apos;t have view access to Top Sheet or Daily Site Requisitions. Ask an
                  administrator to grant one of them.
                </p>
              </div>
            </Card.Body>
          </Card>
        )}

        {/* --- DUAL TABBED INTERFACE --- */}
        <div className="summarizer-tabs">
          <Tabs
            activeKey={visibleTab}
            onSelect={(k) => setActiveTab(k || permittedTabs[0])}
            className="rs-tabs custom-nav-tabs border-0"
          >
            {/* Top Sheet Tab */}
            {tsPermissions.canView && (
              <Tab
                eventKey="top-sheet"
                title={
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:document-text-bold-duotone" className="fs-18" />
                    <span>Top Sheet Summary</span>
                  </div>
                }
              >
                <div className="pt-2">
                  <TopSheetTab
                    companyId={selectedCompanyId}
                    date={formattedDate}
                    permissions={tsPermissions}
                    showAlert={showAlert}
                    active={visibleTab === 'top-sheet'}
                  />
                </div>
              </Tab>
            )}

            {/* Daily Site Requisitions Tab */}
            {dsPermissions.canView && (
              <Tab
                eventKey="daily-site-requisitions"
                title={
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:buildings-bold-duotone" className="fs-18" />
                    <span>Daily Site Requisitions</span>
                  </div>
                }
              >
                <div className="pt-2">
                  <DailySiteRequisitionsTab
                    companyId={selectedCompanyId}
                    date={formattedDate}
                    permissions={dsPermissions}
                    showAlert={showAlert}
                  />
                </div>
              </Tab>
            )}
          </Tabs>
        </div>
      </div>
    </PageAccessGuard>
  )
}

export default RequisitionSummarizerPage
