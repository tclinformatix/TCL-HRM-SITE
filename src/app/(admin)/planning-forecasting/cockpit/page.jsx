'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

import KpiStat from '@/components/planning/KpiStat'
import InsightPanel from '@/components/planning/InsightPanel'
import { portfolioApi } from '../structure/utils/structureApi'
import { dashboardApi } from '../analytics/utils/dashboardApi'
import { insightApi, toPanelInsight } from '../_features/ai/aiApi'

// Centralized ERP Architecture Hooks and Components
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useOpt from '@/hooks/useOpt'

// Cockpit Custom Components
import CockpitFilters from './components/CockpitFilters'
import PortfolioCard from './components/PortfolioCard'
import CockpitApprovals from './components/CockpitApprovals'
import CockpitQuickLinks from './components/CockpitQuickLinks'

const CockpitPage = () => {
  const [company, setCompany] = useState('')
  const [portfolios, setPortfolios] = useState([]) // [{ portfolio, health, rag }]
  const [tier4, setTier4] = useState(false)
  const [insights, setInsights] = useState([])
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState(null)

  // AI Insight Filtering & View state
  const [statusFilter, setStatusFilter] = useState('')
  const [viewMode, setViewMode] = useState('grid')

  // 1. Fetch Module Permissions
  const { loading: permissionsLoading } = useModulePermissions('pf-dashboard')

  // 2. Fetch Lookups (Utils from AI Insights)
  const {
    initLoading,
    companies = [],
    status = {},
  } = useModuleUtils(
    insightApi.getUtils,
    {
      companies: [],
      status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
    }
  )

  // 3. Sync Filters and URL state using global hook
  const { handleCompanyChange } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    urlCompanyKey: 'company_id',
  })

  // Dynamic Status Options from backend utils
  const statusOptions = useMemo(() => {
    if (Array.isArray(status)) {
      return status.map((s) => (typeof s === 'string' ? {
        value: s,
        label: s
      } : s))
    }
    if (status && typeof status === 'object') {
      return Object.entries(status).map(([val, label]) => ({
        value: val,
        label: String(label),
      }))
    }
    return []
  }, [status])

  const loadInsights = useCallback(async (compId, statusVal) => {
    setInsightsLoading(true)
    try {
      const filters = {}
      if (compId) filters.company_id = compId
      if (statusVal) filters.status = statusVal
      const d = await insightApi.list(filters).catch(() => null)
      const list = d?.results || (Array.isArray(d) ? d : [])
      setInsights(list.slice(0, 8).map(toPanelInsight))
    } finally {
      setInsightsLoading(false)
    }
  }, [])

  const ackInsight = useCallback(
    async (ins) => {
      try {
        await insightApi.acknowledge(ins.id)
        loadInsights(company, statusFilter)
      } catch (err) {
        showToast(err.message || 'Failed to acknowledge.', 'danger')
      }
    },
    [company, statusFilter, loadInsights]
  )

  const dismissInsight = useCallback(
    async (ins) => {
      try {
        await insightApi.dismiss(ins.id)
        loadInsights(company, statusFilter)
      } catch (err) {
        showToast(err.message || 'Failed to dismiss.', 'danger')
      }
    },
    [company, statusFilter, loadInsights]
  )

  const loadCockpit = useCallback(async (compId) => {
    if (!compId) return
    setLoading(true)
    setPortfolios([])
    setApiError(null)
    try {
      // Tier 4 — full cockpit bundle (preferred)
      const t4 = await dashboardApi.portfolioHealth(compId).catch(() => null)
      if (t4?.portfolios) {
        setTier4(true)
        setPortfolios(
          t4.portfolios.map((p) => ({
            portfolio: {
              id: p.portfolio_id,
              name: p.name,
            },
            health: p.health,
            rag: p.rag,
          }))
        )
        return
      }
      // Tier 1 fallback — list portfolios + structure-only health rollup
      setTier4(false)
      const list = await portfolioApi.list(compId)
      const rows = list?.results || []
      const withHealth = await Promise.all(
        rows.map(async (pf) => {
          const h = await portfolioApi.health(pf.id).catch(() => null)
          return {
            portfolio: pf,
            health: h?.composite || h?.health || 'not_planned',
            rag: h?.rag,
          }
        })
      )
      setPortfolios(withHealth)
    } catch (err) {
      showToast(err.message || 'Failed to load cockpit.', 'danger')
      setApiError(err)
      setPortfolios([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (company && !initLoading) {
      loadCockpit(company)
      loadInsights(company, statusFilter)
    }
  }, [company, statusFilter, initLoading, loadCockpit, loadInsights])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  // KPIs aggregation
  const kpis = useMemo(() => {
    const agg = {
      green: 0,
      amber: 0,
      red: 0,
      unknown: 0,
    }
    portfolios.forEach(({ rag }) => {
      if (rag) ['green', 'amber', 'red', 'unknown'].forEach((k) => (agg[k] += rag[k] || 0))
    })
    const projectCount = agg.green + agg.amber + agg.red + agg.unknown
    return {
      portfolioCount: portfolios.length,
      projectCount,
      onTrack: agg.green,
      atRisk: agg.amber + agg.red,
    }
  }, [portfolios])

  const handleClearFilters = useCallback(() => {
    setStatusFilter('')
  }, [])

  return (
    <PageAccessGuard featureName="pf-dashboard" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Planning & Forecasting"
        title="Portfolio Cockpit"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Portfolio Cockpit" />

        {/* Global Standard FilterContainer Component with Embedded CompanyFilter */}
        <CockpitFilters
          companyOptions={companyOptions}
          company={company}
          onCompanyChange={handleCompanyChange}
          statusOptions={statusOptions}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onRefresh={() => {
            if (company) {
              loadCockpit(company)
              loadInsights(company, statusFilter)
            }
          }}
          onClearFilters={handleClearFilters}
          loading={loading}
        />

        {/* Tier Info Alert Banner */}
        {!tier4 && (
          <div className="p-3 mb-3 rounded-2 border border-info-subtle bg-info-subtle bg-opacity-20 d-flex align-items-center gap-3 shadow-none">
            <IconifyIcon icon="solar:info-square-bold-duotone" className="text-info fs-18 flex-shrink-0" />
            <div className="flex-grow-1 fs-13 text-muted">
              Showing <strong className="text-dark fw-semibold">structure-only health</strong> (portfolio RAG rollups). Full KPI bundle lights up once the Tier 4 engine ships.
            </div>
          </div>
        )}

        {/* Top KPI Metrics Cards */}
        <Row className="g-3 mb-4">
          <Col xs={12} sm={6} lg={3}>
            <KpiStat
              label="Portfolios"
              value={kpis.portfolioCount}
              sub="Active program containers"
              icon="solar:folder-with-files-bold-duotone"
              variant="primary"
            />
          </Col>
          <Col xs={12} sm={6} lg={3}>
            <KpiStat
              label="Projects"
              value={kpis.projectCount}
              sub="Nested project rollups"
              icon="solar:case-round-bold-duotone"
              variant="info"
            />
          </Col>
          <Col xs={12} sm={6} lg={3}>
            <KpiStat
              label="On Track"
              value={kpis.onTrack}
              sub={kpis.projectCount > 0 ? `${Math.round((kpis.onTrack / kpis.projectCount) * 100)}% of total projects` : 'Healthy baseline'}
              icon="solar:check-circle-bold-duotone"
              variant="success"
            />
          </Col>
          <Col xs={12} sm={6} lg={3}>
            <KpiStat
              label="At Risk / Off"
              value={kpis.atRisk}
              sub={kpis.atRisk > 0 ? 'Requires attention' : 'Zero off-track items'}
              icon="solar:danger-triangle-bold-duotone"
              variant={kpis.atRisk > 0 ? 'danger' : 'secondary'}
            />
          </Col>
        </Row>

        {/* Main Content Layout */}
        <Row className="g-3">
          {/* Left Column: Portfolios Overview */}
          <Col lg={8}>
            <div className="d-flex align-items-center justify-content-between mb-3 mt-1">
              <div className="d-flex align-items-center gap-2">
                <h6 className="fw-bold text-dark mb-0 fs-15">Portfolios Overview</h6>
                <span className="badge bg-secondary-subtle text-secondary border rounded-pill fs-11 px-2 py-0.5">
                  {portfolios.length}
                </span>
              </div>
            </div>

            {loading ? (
              <Row className="g-3">
                {[1, 2, 3, 4].map((i) => (
                  <Col md={viewMode === 'grid' ? 6 : 12} key={i}>
                    <Card className="border shadow-none placeholder-glow mb-2">
                      <CardBody className="p-3">
                        <div className="d-flex justify-content-between mb-2">
                          <span className="placeholder col-6 rounded" style={{ height: '20px' }}></span>
                          <span className="placeholder col-3 rounded-pill" style={{ height: '18px' }}></span>
                        </div>
                        <div className="placeholder col-8 mb-2 rounded" style={{ height: '14px' }}></div>
                        <div className="placeholder col-12 rounded-pill mt-2" style={{ height: '6px' }}></div>
                      </CardBody>
                    </Card>
                  </Col>
                ))}
              </Row>
            ) : portfolios.length === 0 ? (
              <Card className="border shadow-none">
                <CardBody className="text-center py-5">
                  <div className="bg-primary-subtle text-primary rounded-circle d-inline-flex align-items-center justify-content-center p-3 mb-3">
                    <IconifyIcon icon="solar:folder-open-bold-duotone" style={{ fontSize: 40 }} />
                  </div>
                  <h6 className="fw-bold text-dark mb-1">No Portfolios Found</h6>
                  <p className="text-muted mb-3 fs-13">
                    There are no portfolios created for this company yet. Get started by creating your first portfolio.
                  </p>
                  <a href="/planning-forecasting/structure" className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1.5 shadow-sm">
                    <IconifyIcon icon="solar:add-circle-linear" className="fs-16" />
                    <span>Go to Portfolios &amp; Programs</span>
                  </a>
                </CardBody>
              </Card>
            ) : viewMode === 'grid' ? (
              <Row className="g-3">
                {portfolios.map((item) => (
                  <Col md={6} key={item.portfolio.id}>
                    <PortfolioCard portfolioItem={item} viewMode="grid" />
                  </Col>
                ))}
              </Row>
            ) : (
              <div className="d-flex flex-column gap-2">
                {portfolios.map((item) => (
                  <PortfolioCard key={item.portfolio.id} portfolioItem={item} viewMode="list" />
                ))}
              </div>
            )}
          </Col>

          {/* Right Column: AI Insights, Approvals, Quick Links */}
          <Col lg={4}>
            <div className="d-flex align-items-center justify-content-between mb-3 mt-1">
              <h6 className="fw-bold text-dark mb-0 fs-15">Insights &amp; Actions</h6>
            </div>

            {/* AI Early Warnings */}
            <InsightPanel
              insights={insights}
              loading={insightsLoading}
              onAck={ackInsight}
              onDismiss={dismissInsight}
              emptyText="No open AI early-warnings across your portfolios."
              title="AI Predictive Early-Warnings"
            />

            {/* My Approvals Widget */}
            <CockpitApprovals />

            {/* Quick Links Widget */}
            <CockpitQuickLinks />
          </Col>
        </Row>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default CockpitPage
