'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

import KpiStat from '@/components/planning/KpiStat'
import InsightPanel from '@/components/planning/InsightPanel'
import { portfolioApi } from '../structure/utils/structureApi'
import { insightApi, toPanelInsight } from '../_features/ai/aiApi'

// Centralized ERP Architecture Hooks and Components
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useOpt from '@/hooks/useOpt'
import CockpitFilters from './components/CockpitFilters'
import useCockpitTableConfig from './hooks/useCockpitTableConfig'

const CockpitPage = () => {
  const [company, setCompany] = useState('')
  const [insights, setInsights] = useState([])
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [portfolioHealths, setPortfolioHealths] = useState({})

  const searchParams = useSearchParams()
  const pageNo = parseInt(searchParams.get('page') || '1', 10)
  const pageSize = parseInt(searchParams.get('page_size') || '20', 10)

  // 1. Fetch Module Permissions
  const { loading: permissionsLoading } = useModulePermissions('pf-dashboard')

  // 2. Fetch Lookups (Utils)
  const {
    initLoading,
    companies = [],
    status: statusOptions = {},
  } = useModuleUtils(
    portfolioApi.utils,
    {
      companies: [],
      status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
      useParamsObject: true,
    }
  )

  // 3. Sync Filters and URL state using global hook
  const {
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    urlCompanyKey: 'company_id',
  })

  const loadInsights = useCallback(async () => {
    setInsightsLoading(true)
    try {
      const d = await insightApi.list({ status: 'new' }).catch(() => null)
      setInsights((d?.results || []).slice(0, 8).map(toPanelInsight))
    } finally {
      setInsightsLoading(false)
    }
  }, [])

  const ackInsight = useCallback(async (ins) => {
    try { await insightApi.acknowledge(ins.id); loadInsights() } catch (err) { showToast(err.message || 'Failed.', 'danger') }
  }, [loadInsights])
  const dismissInsight = useCallback(async (ins) => {
    try { await insightApi.dismiss(ins.id); loadInsights() } catch (err) { showToast(err.message || 'Failed.', 'danger') }
  }, [loadInsights])

  // 4. Fetch Portfolios
  const fetchPortfoliosFn = useCallback(async (compId, size, pageNum) => {
    return portfolioApi.list(compId, {
      page: pageNum,
      page_size: size,
    })
  }, [])

  const {
    dataList: portfolios,
    pagination,
    loading: portfoliosLoading,
    apiError,
    setApiError,
  } = useFetchList(fetchPortfoliosFn, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    autoFetch: !permissionsLoading && !!company,
  })

  // 5. Dynamic Health Rollup Loading
  useEffect(() => {
    if (portfolios.length > 0) {
      portfolios.forEach(async (pf) => {
        try {
          const h = await portfolioApi.health(pf.id)
          setPortfolioHealths((prev) => ({
            ...prev,
            [pf.id]: h,
          }))
        } catch (e) {
          console.error(`Failed to fetch health for portfolio ${pf.id}:`, e)
        }
      })
    } else {
      setPortfolioHealths({})
    }
  }, [portfolios])

  useEffect(() => {
    if (company && !initLoading) {
      loadInsights()
    }
  }, [company, initLoading, loadInsights])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const { columns, actions } = useCockpitTableConfig({
    portfolioHealths,
    optionMaps: statusOptions,
  })

  const kpis = useMemo(() => {
    let projectCount = 0
    let onTrack = 0
    let atRisk = 0

    portfolios.forEach((pf) => {
      const h = portfolioHealths[pf.id]
      if (h) {
        projectCount += h.project_count || 0
        if (h.rag_breakdown) {
          onTrack += h.rag_breakdown.green || 0
          atRisk += (h.rag_breakdown.amber || 0) + (h.rag_breakdown.red || 0)
        }
      }
    })

    return {
      portfolioCount: pagination?.totalRecords || portfolios.length,
      projectCount,
      onTrack,
      atRisk,
    }
  }, [portfolios, portfolioHealths, pagination?.totalRecords])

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

        <CockpitFilters
          companyOptions={companyOptions}
          company={company}
          onCompanyChange={handleCompanyChange}
        />

        <Row className="g-3 mb-1 animate__animated animate__fadeIn">
          <Col xs={6} md={3}><KpiStat label="Portfolios" value={kpis.portfolioCount} icon="solar:folder-with-files-broken" variant="primary" /></Col>
          <Col xs={6} md={3}><KpiStat label="Projects" value={kpis.projectCount} icon="solar:case-round-broken" variant="info" /></Col>
          <Col xs={6} md={3}><KpiStat label="On Track" value={kpis.onTrack} icon="solar:check-circle-broken" variant="success" /></Col>
          <Col xs={6} md={3}><KpiStat label="At Risk / Off" value={kpis.atRisk} icon="solar:danger-triangle-broken" variant="danger" /></Col>
        </Row>

        <Row>
          <Col lg={12}>
            <SmartTableSection
              label="Portfolios"
              data={portfolios}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={portfoliosLoading}
              company={company}
              emptyText="No portfolios yet — create one in Portfolios & Programs."
              selectCompanyText="Select a company to load portfolios."
            />
          </Col>
        </Row>

        <Row className="mt-3 g-3">
          <Col lg={8}>
            <InsightPanel
              insights={insights}
              loading={insightsLoading}
              onAck={ackInsight}
              onDismiss={dismissInsight}
              emptyText="No open AI early-warnings across your portfolios."
            />
          </Col>
          <Col lg={4}>
            <Card className="border shadow-sm h-100">
              <CardBody>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <IconifyIcon icon="solar:checklist-minimalistic-broken" className="text-primary fs-16" />
                  <span className="fw-semibold fs-13">My Approvals</span>
                </div>
                <p className="text-muted small mb-0">Pending approvals across the portfolio surface here (wired with the signatory inbox in a later pass).</p>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default CockpitPage
