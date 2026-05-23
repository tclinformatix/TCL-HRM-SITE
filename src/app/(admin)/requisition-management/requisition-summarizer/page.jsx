'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, Row, Col, Form, Button, Tabs, Tab, Alert, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'

import { summarizerApi } from './utils/summarizerApi'
import TopSheetTab from './components/TopSheetTab'
import DailySiteRequisitionsTab from './components/DailySiteRequisitionsTab'

const RequisitionSummarizerPage = () => {
  // --- Date state (defaults to today) ---
  const today = new Date()
  const [selectedYear, setSelectedYear] = useState(today.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth()) // 0-11
  const [selectedDay, setSelectedDay] = useState(today.getDate())

  // --- Filtering & Lookup states ---
  const [companies, setCompanies] = useState([])
  const [selectedCompanyId, setSelectedCompanyId] = useState('')
  const [projects, setProjects] = useState([])
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [searchText, setSearchText] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  // --- UI state ---
  const [activeTab, setActiveTab] = useState('top-sheet')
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
      setSelectedDay(daysInMonth)
    }
  }, [selectedYear, selectedMonth, daysInMonth])

  // Format active date to YYYY-MM-DD
  const formattedDate = useMemo(() => {
    const pad = (n) => String(n).padStart(2, '0')
    return `${selectedYear}-${pad(selectedMonth + 1)}-${pad(selectedDay)}`
  }, [selectedYear, selectedMonth, selectedDay])

  // Debounced search text
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText)
    }, 450)
    return () => clearTimeout(timer)
  }, [searchText])

  // Fetch initial company and lookups
  useEffect(() => {
    const fetchCompanies = async () => {
      setLoadingLookups(true)
      try {
        const data = await summarizerApi.getSummaryHeaderUtils()
        setCompanies(data.companies || [])
        if (data.companies && data.companies.length > 0) {
          setSelectedCompanyId(String(data.companies[0].id))
        }
      } catch (err) {
        showAlert('Failed to load companies dropdown', 'danger')
      } finally {
        setLoadingLookups(false)
      }
    }
    fetchCompanies()
  }, [])

  // Fetch projects when selectedCompanyId changes
  useEffect(() => {
    const fetchProjects = async () => {
      if (!selectedCompanyId) {
        setProjects([])
        return
      }
      try {
        const data = await summarizerApi.getSummaryHeaderUtils(selectedCompanyId)
        setProjects(data.project || [])
      } catch (err) {
        console.error('Failed to fetch projects', err)
      }
    }
    fetchProjects()
  }, [selectedCompanyId])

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
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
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

              {/* Top Filters: Company & Search */}
              <Col md={9} sm={8} className="d-flex gap-3 flex-wrap justify-content-md-end mt-2 mt-md-0">
                {/* Company Select */}
                <div style={{ minWidth: '220px' }}>
                  <Form.Group controlId="companyHeaderChoose">
                    <Form.Label className="small fw-bold text-uppercase text-muted tracking-wider">
                      Company
                    </Form.Label>
                    {loadingLookups ? (
                      <div className="d-flex align-items-center gap-2 py-1">
                        <Spinner animation="border" size="sm" />
                        <small className="text-muted">Loading...</small>
                      </div>
                    ) : (
                      <Form.Select
                        value={selectedCompanyId}
                        onChange={(e) => setSelectedCompanyId(e.target.value)}
                        className="border-0 shadow-xs fw-semibold"
                      >
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.company_name}
                          </option>
                        ))}
                      </Form.Select>
                    )}
                  </Form.Group>
                </div>

                {/* Project Filter select */}
                <div style={{ minWidth: '200px' }}>
                  <Form.Group controlId="projectHeaderChoose">
                    <Form.Label className="small fw-bold text-uppercase text-muted tracking-wider">
                      Project Filter
                    </Form.Label>
                    <Form.Select
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="border-0 shadow-xs fw-semibold"
                    >
                      <option value="">All Projects</option>
                      {projects.map((p) => (
                        <option key={p.project_code} value={p.project_code}>
                          {p.project_name}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </div>

                {/* Search Text */}
                <div style={{ minWidth: '250px' }}>
                  <Form.Group controlId="searchHeaderChoose">
                    <Form.Label className="small fw-bold text-uppercase text-muted tracking-wider">
                      Search Requisition
                    </Form.Label>
                    <div className="input-group">
                      <span className="input-group-text bg-white border-0 shadow-xs">
                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                      </span>
                      <Form.Control
                        type="text"
                        placeholder="Search summaries..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        className="border-0 shadow-xs"
                      />
                    </div>
                  </Form.Group>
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
                      onClick={() => setSelectedMonth(idx)}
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
                      onClick={() => setSelectedDay(d)}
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
            onSelect={(k) => setActiveTab(k)}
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
                  projectId={selectedProjectId}
                  date={formattedDate}
                  search={debouncedSearch}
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
                  search={debouncedSearch}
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
