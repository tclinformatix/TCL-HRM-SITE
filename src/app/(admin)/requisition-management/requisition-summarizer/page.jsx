'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, Row, Col, Form, Button, Tabs, Tab, Alert, Spinner } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { usePagePermissions } from '@/hooks/usePermissions'

import { summarizerApi } from './utils/summarizerApi'
import TopSheetTab from './components/TopSheetTab'
import DailySiteRequisitionsTab from './components/DailySiteRequisitionsTab'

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
  const activeTab = useMemo(() => {
    return searchParams.get('tab') || 'top-sheet'
  }, [searchParams])

  const [loadingLookups, setLoadingLookups] = useState(false)
  const [alertState, setAlertState] = useState({ show: false, message: '', type: 'success' })

  // --- Permissions ---
  const {
    loading: tsPermLoading,
    hasPermission: hasTsPermission,
    isSuperUser: isTsSuper,
  } = usePagePermissions('top-sheet', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export', 'excel-export'])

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
    'excel-export',
  ])

  const tsPermissions = useMemo(
    () => ({
      canView: hasTsPermission('view'),
      canCreate: hasTsPermission('create'),
      canUpdate: hasTsPermission('update'),
      canDelete: hasTsPermission('delete'),
      canAuditView: hasTsPermission('audit-view'),
      canAuditViewModel: hasTsPermission('audit-view-model'),
      canExport: hasTsPermission('export') || hasTsPermission('excel-export'),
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
      canExport: hasDsPermission('export') || hasDsPermission('excel-export'),
      isSuperUser: isDsSuper,
    }),
    [hasDsPermission, isDsSuper],
  )

  const permissionsLoading = tsPermLoading || dsPermLoading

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
    setAlertState({ show: true, message, type })
    setTimeout(() => {
      setAlertState({ show: false, message: '', type: 'success' })
    }, 4000)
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
    <PageAccessGuard featureName="top-sheet" requiredAction="view">
      <div className="container-fluid px-0 requisition-summarizer-page">
        <PageTitle subName="Requisition Management" title="Requisition Summarizer" />

        {/* Global Notifications */}
        {alertState.show && (
          <Alert
            variant={alertState.type}
            dismissible
            onClose={() => setAlertState({ show: false, message: '', type: 'success' })}
            className="d-flex align-items-center gap-2 shadow-sm border-0">
            <IconifyIcon
              icon={alertState.type === 'danger' ? 'solar:danger-triangle-bold' : 'solar:check-circle-bold'}
              className="fs-18 flex-shrink-0"
            />
            {alertState.message}
          </Alert>
        )}

        {/* --- Default Company + Date Filter Card --- */}
        <Card className="rs-card mb-4">
          <Card.Body className="py-2">
            <Row className="align-items-end g-2">
              <Col xs={12} md={4}>
                {loadingLookups ? (
                  <div className="d-flex align-items-center gap-2 py-4">
                    <Spinner animation="border" size="sm" />
                    <small className="text-muted">Loading...</small>
                  </div>
                ) : (
                  <UniversalSearchableDropdown
                    label="Company"
                    required
                    options={companyDropdownOptions}
                    value={selectedCompanyId}
                    onChange={(e) => patchUrl({ company: e.target.value })}
                    placeholder="Select company..."
                    showIcon={false}
                  />
                )}
              </Col>

              <Col xs={12} md={3}>
                <Form.Group controlId="requisitionSummaryDateFilter">
                  <Form.Label className="small mb-1">Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={selectedDate}
                    onChange={(e) => patchUrl({ date: e.target.value })}
                    max="9999-12-31"
                  />
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* --- DUAL TABBED INTERFACE --- */}
        <div className="summarizer-tabs">
          <Tabs activeKey={activeTab} onSelect={(k) => patchUrl({ tab: k })} className="mb-4 custom-nav-tabs border-0 gap-2 rs-tabs">
            {/* Top Sheet Tab */}
            {tsPermissions.canView && (
              <Tab
                eventKey="top-sheet"
                title={
                  <div className="d-flex align-items-center gap-2 px-2 py-1">
                    <IconifyIcon icon="solar:document-text-bold-duotone" className="fs-18" />
                    <span className="fw-semibold">Top Sheet</span>
                  </div>
                }>
                <TopSheetTab companyId={selectedCompanyId} date={formattedDate} permissions={tsPermissions} showAlert={showAlert} />
              </Tab>
            )}

            {/* Daily Site Requisitions Tab */}
            {dsPermissions.canView && (
              <Tab
                eventKey="daily-site-requisitions"
                title={
                  <div className="d-flex align-items-center gap-2 px-2 py-1">
                    <IconifyIcon icon="solar:buildings-bold-duotone" className="fs-18" />
                    <span className="fw-semibold">Daily Site Requisitions</span>
                  </div>
                }>
                <DailySiteRequisitionsTab companyId={selectedCompanyId} date={formattedDate} permissions={dsPermissions} showAlert={showAlert} />
              </Tab>
            )}
          </Tabs>
        </div>
      </div>
    </PageAccessGuard>
  )
}

export default RequisitionSummarizerPage
