'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
// import PageAccessGuard from '@/components/guards/PageAccessGuard' // TEMP: permission gating disabled for design review
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import FilterContainer from '@/components/ui/FilterContainer'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
// import { usePagePermissions } from '@/hooks/usePermissions' // TEMP: permission gating disabled for design review
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'

import KpiStat from '@/components/planning/KpiStat'
import RagChip from '@/components/planning/RagChip'
import StatusBadge from '@/components/planning/StatusBadge'
import EntityLink from '@/components/planning/EntityLink'
import InsightPanel from '@/components/planning/InsightPanel'
import { planningCommonApi } from '../_shared/planningApi'
import { portfolioApi } from '../structure/utils/structureApi'
import { dashboardApi } from '../analytics/utils/dashboardApi'
import { insightApi, toPanelInsight } from '../_features/ai/aiApi'

const CockpitPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  // TEMP (design review): permission gating bypassed.
  // const { loading: permissionsLoading } = usePagePermissions('pf-dashboard', ['view'])
  const permissionsLoading = false

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [initLoading, setInitLoading] = useState(true)
  const [loading, setLoading] = useState(false)
  const [portfolios, setPortfolios] = useState([]) // [{ portfolio, health }]
  const [tier4, setTier4] = useState(false)
  const [insights, setInsights] = useState([])
  const [insightsLoading, setInsightsLoading] = useState(false)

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

  const loadCockpit = useCallback(async (compId) => {
    if (!compId) return
    setLoading(true)
    try {
      // Tier 4 — full cockpit bundle (preferred). Portfolio-health (no portfolio) → {portfolios:[{portfolio_id,name,health}]}.
      const t4 = await dashboardApi.portfolioHealth(compId).catch(() => null)
      if (t4?.portfolios) {
        setTier4(true)
        setPortfolios(t4.portfolios.map((p) => ({ portfolio: { id: p.portfolio_id, name: p.name }, health: p.health })))
        return
      }
      // Tier 1 fallback — list portfolios + structure-only health rollup.
      setTier4(false)
      const list = await portfolioApi.list(compId)
      const rows = list?.results || []
      const withHealth = await Promise.all(
        rows.map(async (pf) => {
          const h = await portfolioApi.health(pf.id).catch(() => null)
          return { portfolio: pf, health: h?.composite || h?.health || 'not_planned', rag: h?.rag }
        }),
      )
      setPortfolios(withHealth)
    } catch (err) {
      showToast(err.message || 'Failed to load cockpit.', 'danger')
      setPortfolios([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await planningCommonApi.getUtils()
        const list = data?.companies || []
        setCompanies(list)
        if (list.length) {
          const urlCompany = searchParams.get('company_id')
          const target = urlCompany && list.some((c) => String(c.id) === String(urlCompany)) ? urlCompany : String(list[0].id)
          setCompany(target)
          await loadCockpit(target)
          loadInsights()
          if (!urlCompany) patchUrl('company_id', target)
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setPortfolios([])
      await loadCockpit(id)
      patchUrl('company_id', id)
    },
    [loadCockpit, patchUrl],
  )

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])

  const kpis = useMemo(() => {
    const agg = { green: 0, amber: 0, red: 0, unknown: 0 }
    portfolios.forEach(({ rag }) => {
      if (rag) ['green', 'amber', 'red', 'unknown'].forEach((k) => (agg[k] += rag[k] || 0))
    })
    return {
      portfolioCount: portfolios.length,
      projectCount: agg.green + agg.amber + agg.red + agg.unknown,
      onTrack: agg.green,
      atRisk: agg.amber + agg.red,
    }
  }, [portfolios])

  if (permissionsLoading || initLoading) {
    return <LoadingComponent message={permissionsLoading ? 'Checking permissions…' : 'Loading cockpit…'} />
  }

  return (
    /* TEMP: <PageAccessGuard featureName="pf-dashboard" requiredAction="view"> disabled for design review */
    <>
      <>
        <PageTitle title="Portfolio Cockpit" />

        <FilterContainer activeFilterCount={0}>
          <Row className="g-2">
            <Col xs={12} sm={6} md={4} lg={3}>
              <UniversalSearchableDropdown
                options={companyOptions}
                value={company}
                label="Company"
                onChange={(e) => handleCompanyChange(e.target.value)}
                placeholder="Select Company"
                showIcon={false}
                required
              />
            </Col>
          </Row>
        </FilterContainer>

        {!tier4 && (
          <InfoAlert variant="info">
            Showing <strong>structure-only health</strong> (portfolio RAG rollups). The full KPI bundle
            (on-time %, on-budget %, exposure, AI warnings) lights up once the Dashboard engine ships in Tier 4.
          </InfoAlert>
        )}

        <Row className="g-3 mb-1">
          <Col xs={6} md={3}><KpiStat label="Portfolios" value={kpis.portfolioCount} icon="solar:folder-with-files-broken" variant="primary" /></Col>
          <Col xs={6} md={3}><KpiStat label="Projects" value={kpis.projectCount} icon="solar:case-round-broken" variant="info" /></Col>
          <Col xs={6} md={3}><KpiStat label="On Track" value={kpis.onTrack} icon="solar:check-circle-broken" variant="success" /></Col>
          <Col xs={6} md={3}><KpiStat label="At Risk / Off" value={kpis.atRisk} icon="solar:danger-triangle-broken" variant="danger" /></Col>
        </Row>

        <Row>
          <Col lg={8}>
            {loading ? (
              <Card className="border"><CardBody className="text-center py-5 text-muted">Loading portfolios…</CardBody></Card>
            ) : portfolios.length === 0 ? (
              <Card className="border">
                <CardBody className="text-center py-5">
                  <IconifyIcon icon="solar:folder-open-broken" className="text-muted mb-2" style={{ fontSize: 40 }} />
                  <p className="text-muted mb-0">No portfolios yet — create one in Portfolios &amp; Programs.</p>
                  <a href="/planning-forecasting/structure" className="btn btn-sm btn-soft-primary mt-3">Go to Portfolios &amp; Programs</a>
                </CardBody>
              </Card>
            ) : (
              <Row className="g-3">
                {portfolios.map(({ portfolio, health }) => (
                  <Col md={6} key={portfolio.id}>
                    <Card className="border h-100">
                      <CardBody>
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <div>
                            <EntityLink type="portfolio" id={portfolio.id} label={portfolio.name} plain />
                            <div className="text-muted font-monospace small">{portfolio.code}</div>
                          </div>
                          <RagChip level={health} />
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <StatusBadge value={portfolio.status} status_display={portfolio.status_display} />
                          {portfolio.owner_name && <span className="text-muted small">· {portfolio.owner_name}</span>}
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                ))}
              </Row>
            )}
          </Col>

          <Col lg={4}>
            <InsightPanel
              insights={insights}
              loading={insightsLoading}
              onAck={ackInsight}
              onDismiss={dismissInsight}
              emptyText="No open AI early-warnings across your portfolios."
            />
            <Card className="border">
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
      </>
    </>
  )
}

export default CockpitPage
