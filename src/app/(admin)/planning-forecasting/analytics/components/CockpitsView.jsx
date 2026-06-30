'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import RagChip from '@/components/planning/RagChip'
import KpiStat from '@/components/planning/KpiStat'
import EntityLink from '@/components/planning/EntityLink'
import { dashboardApi } from '../utils/dashboardApi'

/**
 * CockpitsView — Dashboards & Reports ▸ Cockpits (frontend doc tier4 dashboard Screen A).
 * Portfolio → program → project RAG drill-down with the canonical KPI bundle, cache-first
 * with a freshness/refresh affordance. Every node deep-links into the Workspace (full circle).
 */
const pct = (v) => (v == null || v === '' ? '—' : `${Number(v).toFixed(0)}%`)

const CockpitsView = ({ companyId }) => {
  const [portfolios, setPortfolios] = useState([])
  const [selected, setSelected] = useState(null)
  const [cockpit, setCockpit] = useState(null) // { data, computed_at, is_stale, grid }
  const [loadingList, setLoadingList] = useState(false)
  const [loadingCockpit, setLoadingCockpit] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const loadList = useCallback(async () => {
    if (!companyId) return
    setLoadingList(true)
    setSelected(null)
    setCockpit(null)
    try {
      const d = await dashboardApi.portfolioHealth(companyId)
      setPortfolios(d?.portfolios || [])
    } catch (err) {
      showToast(err.message || 'Failed to load cockpits.', 'danger')
      setPortfolios([])
    } finally {
      setLoadingList(false)
    }
  }, [companyId])

  useEffect(() => { loadList() }, [loadList])

  const openPortfolio = useCallback(async (pf, refresh = false) => {
    setSelected(pf)
    setLoadingCockpit(true)
    try {
      const d = await dashboardApi.portfolioHealth(companyId, pf.portfolio_id, refresh)
      setCockpit(d)
    } catch (err) {
      showToast(err.message || 'Failed to load portfolio cockpit.', 'danger')
      setCockpit(null)
    } finally {
      setLoadingCockpit(false)
    }
  }, [companyId])

  const refresh = useCallback(async () => {
    if (!selected) return
    setRefreshing(true)
    try {
      await dashboardApi.refresh('portfolio', selected.portfolio_id)
      await openPortfolio(selected, true)
      showToast('Cockpit refreshed.', 'success')
    } catch (err) {
      showToast(err.message || 'Refresh failed.', 'danger')
    } finally {
      setRefreshing(false)
    }
  }, [selected, openPortfolio])

  const portfolioKpis = useMemo(() => cockpit?.data?.kpis?.portfolio || {}, [cockpit])
  const counts = portfolioKpis.project_count_by_health || {}

  if (!companyId) return <InfoAlert variant="info" className="mb-0">Select a company to view cockpits.</InfoAlert>
  if (loadingList) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading cockpits…</div>

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center gap-2 mb-2">
          <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary fs-16" />
          <h6 className="mb-0 fw-semibold">Portfolios</h6>
        </div>
        {portfolios.length === 0 ? (
          <InfoAlert variant="info" className="mb-0">No portfolios yet — create one in Portfolios &amp; Programs.</InfoAlert>
        ) : (
          <div className="d-flex flex-column gap-2">
            {portfolios.map((pf) => (
              <Card key={pf.portfolio_id} className={`border ${selected?.portfolio_id === pf.portfolio_id ? 'border-primary' : ''}`} role="button" onClick={() => openPortfolio(pf)}>
                <CardBody className="p-2 px-3 d-flex align-items-center justify-content-between">
                  <div>
                    <div className="fw-semibold fs-13">{pf.name}</div>
                    {pf.as_of_date && <div className="text-muted small">{formatDate(pf.as_of_date)}</div>}
                  </div>
                  <RagChip level={pf.health} />
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Col>

      <Col lg={8}>
        {!selected ? (
          <InfoAlert variant="info" className="mb-0">Select a portfolio to drill into program &amp; project health.</InfoAlert>
        ) : loadingCockpit ? (
          <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading cockpit…</div>
        ) : (
          <>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div className="d-flex align-items-center gap-2">
                <h6 className="mb-0 fw-semibold">{selected.name}</h6>
                <RagChip level={cockpit?.data?.health || selected.health} />
              </div>
              <div className="d-flex align-items-center gap-2">
                {cockpit?.computed_at && <span className="text-muted small">As of {formatDate(cockpit.computed_at)}{cockpit.is_stale && <span className="text-warning ms-1">(stale)</span>}</span>}
                <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={refreshing} onClick={refresh}>Refresh</AppButton>
              </div>
            </div>

            <Row className="g-2 mb-3">
              <Col xs={6} md={3}><KpiStat label="On Time" value={pct(portfolioKpis.on_time_pct)} icon="solar:clock-circle-broken" variant="success" /></Col>
              <Col xs={6} md={3}><KpiStat label="On Budget" value={pct(portfolioKpis.on_budget_pct)} icon="solar:wallet-money-broken" variant="info" /></Col>
              <Col xs={6} md={3}><KpiStat label="Aligned" value={pct(portfolioKpis.strategic_alignment_pct)} icon="solar:target-broken" variant="primary" /></Col>
              <Col xs={6} md={3}><KpiStat label="Red / Amber / Green" value={`${counts.red || 0}/${counts.amber || 0}/${counts.green || 0}`} icon="solar:traffic-broken" variant="warning" /></Col>
            </Row>

            <Row>
              <Col md={5}>
                <div className="text-muted text-uppercase fw-semibold mb-1" style={{ fontSize: '0.66rem' }}>Programs</div>
                {(cockpit?.grid?.programs || []).length === 0 ? <span className="text-muted small">No programs.</span> : (
                  <div className="d-flex flex-column gap-1">
                    {cockpit.grid.programs.map((pr) => (
                      <div key={pr.program_id} className="d-flex align-items-center justify-content-between border rounded px-2 py-1">
                        <span className="fs-13">{pr.name}</span>
                        <RagChip level={pr.health} />
                      </div>
                    ))}
                  </div>
                )}
              </Col>
              <Col md={7}>
                <div className="text-muted text-uppercase fw-semibold mb-1" style={{ fontSize: '0.66rem' }}>Projects</div>
                {(cockpit?.grid?.projects || []).length === 0 ? <span className="text-muted small">No projects.</span> : (
                  <div className="d-flex flex-column gap-1">
                    {cockpit.grid.projects.map((p) => (
                      <div key={p.project_code} className="d-flex align-items-center justify-content-between border rounded px-2 py-1">
                        <EntityLink type="project" id={p.project_code} projectCode={p.project_code} label={p.name} />
                        <RagChip level={p.health} />
                      </div>
                    ))}
                  </div>
                )}
              </Col>
            </Row>
          </>
        )}
      </Col>
    </Row>
  )
}

export default CockpitsView
