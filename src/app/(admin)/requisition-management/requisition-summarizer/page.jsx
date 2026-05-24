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

  // --- Date state derived from URL ---
  const selectedYear = useMemo(() => {
    const y = searchParams.get('year')
    return y ? Number(y) : today.getFullYear()
  }, [searchParams, today])

  const selectedMonth = useMemo(() => {
    const m = searchParams.get('month')
    return m ? Number(m) - 1 : today.getMonth() // 0-11
  }, [searchParams, today])

  const selectedDay = useMemo(() => {
    const d = searchParams.get('day')
    return d ? Number(d) : today.getDate()
  }, [searchParams, today])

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
  } = usePagePermissions('daily-site-requisitions', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export', 'excel-export'])

  const tsPermissions = useMemo(() => ({
    canView: hasTsPermission('view'),
    canCreate: hasTsPermission('create'),
    canUpdate: hasTsPermission('update'),
    canDelete: hasTsPermission('delete'),
    canAuditView: hasTsPermission('audit-view'),
    canAuditViewModel: hasTsPermission('audit-view-model'),
    canExport: hasTsPermission('export') || hasTsPermission('excel-export'),
    isSuperUser: isTsSuper,
  }), [hasTsPermission, isTsSuper])

  const dsPermissions = useMemo(() => ({
    canView: hasDsPermission('view'),
    canCreate: hasDsPermission('create'),
    canUpdate: hasDsPermission('update'),
    canDelete: hasDsPermission('delete'),
    canAuditView: hasDsPermission('audit-view'),
    canAuditViewModel: hasDsPermission('audit-view-model'),
    canExport: hasDsPermission('export') || hasDsPermission('excel-export'),
    isSuperUser: isDsSuper,
  }), [hasDsPermission, isDsSuper])

  const permissionsLoading = tsPermLoading || dsPermLoading

  // Dynamic day boundaries
  const daysInMonth = useMemo(() => {
    return new Date(selectedYear, selectedMonth + 1, 0).getDate()
  }, [selectedYear, selectedMonth])

  // Constrain selected day when switching months
  useEffect(() => {
    if (selectedDay > daysInMonth) {
      patchUrl({ day: String(daysInMonth) })
    }
  }, [selectedYear, selectedMonth, daysInMonth, selectedDay, patchUrl])

  // Initialize date parameters in URL if not present
  useEffect(() => {
    const updates = {}
    if (!searchParams.get('year')) updates.year = String(today.getFullYear())
    if (!searchParams.get('month')) updates.month = String(today.getMonth() + 1)
    if (!searchParams.get('day')) updates.day = String(today.getDate())
    if (Object.keys(updates).length > 0) {
      patchUrl(updates)
    }
  }, [searchParams, today, patchUrl])

  // Format active date to YYYY-MM-DD
  const formattedDate = useMemo(() => {
    const pad = (n) => String(n).padStart(2, '0')
    return `${selectedYear}-${pad(selectedMonth + 1)}-${pad(selectedDay)}`
  }, [selectedYear, selectedMonth, selectedDay])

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

  // Year list choices
  const years = useMemo(() => {
    const current = new Date().getFullYear()
    const list = []
    for (let y = current - 5; y <= current + 5; y++) {
      list.push(y)
    }
    return list
  }, [])

  // Month list names
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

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
      <div className="container-fluid px-0">
        <PageTitle subName="Requisition Management" title="Requisition Summarizer" />

        {/* Global Notifications */}
        {alertState.show && (
          <Alert
            variant={alertState.type}
            dismissible
            onClose={() => setAlertState({ show: false, message: '', type: 'success' })}
            className="d-flex align-items-center gap-2 shadow-sm border-0"
          >
            <IconifyIcon
              icon={alertState.type === 'danger' ? 'solar:danger-triangle-bold' : 'solar:check-circle-bold'}
              className="fs-18 flex-shrink-0"
            />
            {alertState.message}
          </Alert>
        )}

        {/* --- PREMIUM CALENDAR SELECTOR HEADER CARD --- */}
        <Card className="border-0 shadow-sm mb-4 bg-light bg-gradient">
          <Card.Body className="p-4">
            <Row className="g-3 align-items-center mb-3">
              {/* Year Dropdown */}
              <Col md={3} sm={4}>
                <Form.Group controlId="yearChooseSelect">
                  <Form.Label className="small fw-bold text-uppercase text-muted tracking-wider">
                    Select Year
                  </Form.Label>
                  <Form.Select
                    value={selectedYear}
                    onChange={(e) => patchUrl({ year: e.target.value })}
                    className="border-0 shadow-xs fw-semibold"
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Top Filters: Company Selection */}
              <Col md={9} sm={8} className="d-flex justify-content-md-end mt-2 mt-md-0">
                {/* Searchable Company Select */}
                <div style={{ minWidth: '320px' }}>
                  {loadingLookups ? (
                    <div className="d-flex align-items-center gap-2 py-4">
                      <Spinner animation="border" size="sm" />
                      <small className="text-muted">Loading...</small>
                    </div>
                  ) : (
                    <UniversalSearchableDropdown
                      options={companyDropdownOptions}
                      value={selectedCompanyId}
                      onChange={(e) => patchUrl({ company: e.target.value })}
                      placeholder="Select Company..."
                      label={<span className="small fw-bold text-uppercase text-muted tracking-wider">Company</span>}
                      showIcon={false}
                      compact
                    />
                  )}
                </div>
              </Col>
            </Row>

            {/* Months Pills Selector */}
            <div className="mb-4">
              <Form.Label className="small fw-bold text-uppercase text-muted tracking-wider mb-2 d-block">
                Select Month
              </Form.Label>
              <div className="d-flex flex-wrap gap-2">
                {months.map((m, idx) => {
                  const isActive = selectedMonth === idx
                  return (
                    <Button
                      key={m}
                      variant={isActive ? 'primary' : 'outline-primary'}
                      onClick={() => patchUrl({ month: String(idx + 1) })}
                      size="sm"
                      className={`rounded-pill px-3 py-1 text-capitalize border-0 ${
                        isActive ? 'shadow bg-primary text-white' : 'bg-white text-dark shadow-xs'
                      }`}
                    >
                      {m.substring(0, 3)}
                    </Button>
                  )
                })}
              </div>
            </div>

            {/* Days Grid Selector */}
            <div>
              <Form.Label className="small fw-bold text-uppercase text-muted tracking-wider mb-2 d-block">
                Select Day
              </Form.Label>
              <div className="d-flex flex-wrap gap-2">
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
                  const isActive = selectedDay === d
                  return (
                    <Button
                      key={d}
                      variant={isActive ? 'primary' : 'light'}
                      onClick={() => patchUrl({ day: String(d) })}
                      size="sm"
                      style={{ width: '38px', height: '38px' }}
                      className={`d-flex align-items-center justify-content-center fw-semibold border-0 ${
                        isActive ? 'shadow bg-primary text-white' : 'bg-white text-dark shadow-xs'
                      }`}
                    >
                      {d}
                    </Button>
                  )
                })}
              </div>
            </div>
          </Card.Body>
        </Card>

        {/* --- DUAL TABBED INTERFACE --- */}
        <div className="summarizer-tabs">
          <Tabs
            activeKey={activeTab}
            onSelect={(k) => patchUrl({ tab: k })}
            className="mb-4 custom-nav-tabs border-0 gap-2"
          >
            {/* Top Sheet Tab */}
            {tsPermissions.canView && (
              <Tab
                eventKey="top-sheet"
                title={
                  <div className="d-flex align-items-center gap-2 px-2 py-1">
                    <IconifyIcon icon="solar:document-text-bold-duotone" className="fs-18" />
                    <span className="fw-semibold">Top Sheet</span>
                  </div>
                }
              >
                <TopSheetTab
                  companyId={selectedCompanyId}
                  date={formattedDate}
                  permissions={tsPermissions}
                  showAlert={showAlert}
                />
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
                }
              >
                <DailySiteRequisitionsTab
                  companyId={selectedCompanyId}
                  date={formattedDate}
                  permissions={dsPermissions}
                  showAlert={showAlert}
                />
              </Tab>
            )}
          </Tabs>
        </div>
      </div>
    </PageAccessGuard>
  )
}

export default RequisitionSummarizerPage
