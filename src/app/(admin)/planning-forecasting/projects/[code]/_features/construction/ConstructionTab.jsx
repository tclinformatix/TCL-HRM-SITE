'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import KpiStat from '@/components/planning/KpiStat'
import StatusBadge from '@/components/planning/StatusBadge'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import { contractApi } from '../../../../construction/utils/constructionApi'
import { wipApi } from '../../../../construction/utils/wipApi'

/**
 * ConstructionTab — the project's contract snapshot inside the Project Workspace
 * (frontend doc tier5 §Where it lives). Surfaces the active contract + WIP position and deep-links
 * to the full Construction & WIP page for the heavy workflows.
 */
const ConstructionTab = ({ projectCode, companyId }) => {
  const [contracts, setContracts] = useState([])
  const [wip, setWip] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, w] = await Promise.all([
        contractApi.list({ ...(companyId ? { company_id: companyId } : {}), project_code: projectCode }).catch(() => null),
        wipApi.report({ project_code: projectCode }).catch(() => null),
      ])
      setContracts(c?.results || [])
      setWip(w?.data || w)
    } catch (err) {
      showToast(err.message || 'Failed to load construction.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, projectCode])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Loading construction…
      </div>
    )
  }

  const net = Number(wip?.over_under_billed) || 0

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        <a
          href="/planning-forecasting/construction"
          className="btn btn-sm btn-soft-primary d-inline-flex align-items-center gap-1"
        >
          <IconifyIcon icon="solar:square-arrow-right-up-broken" />
          Open Construction &amp; WIP
        </a>
      </div>

      {contracts.length === 0 ? (
        <InfoAlert variant="info">
          No contract on this project yet. Create one in <strong>Construction &amp; WIP ▸ Contracts</strong>.
        </InfoAlert>
      ) : (
        <Row className="g-3 mb-3">
          {contracts.map((c) => (
            <Col md={6} key={c.id}>
              <Card className="border h-100">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <h6 className="mb-0 fw-semibold">{c.contract_no}</h6>
                      <div className="text-muted small">
                        {c.title} · {c.client_name}
                      </div>
                    </div>
                    <StatusBadge value={c.status} status_display={c.status_display} />
                  </div>
                  <Row>
                    <Col xs={6}>
                      <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>
                        Contract Value
                      </div>
                      <div className="fw-semibold">
                        {formatAmount(c.contract_value || 0)} {c.currency_code || ''}
                      </div>
                    </Col>
                    <Col xs={6}>
                      <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>
                        Type
                      </div>
                      <div>{c.contract_type_display || c.contract_type}</div>
                    </Col>
                  </Row>
                  <div className="mt-2">
                    <ApprovalSummary modelName="Contract" objectId={c.id} status={c.status} />
                  </div>
                </CardBody>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {wip && (
        <>
          <h6 className="fw-semibold mb-2 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:wallet-money-broken" className="text-primary" />
            WIP Position
          </h6>
          <Row className="g-2">
            <Col xs={6} md={3}>
              <KpiStat
                label="% Complete"
                value={wip.percent_complete != null ? `${Number(wip.percent_complete).toFixed(1)}%` : '—'}
                icon="solar:chart-2-broken"
                variant="primary"
              />
            </Col>
            <Col xs={6} md={3}>
              <KpiStat
                label="Costs to Date"
                value={formatAmount(wip.total_costs_to_date || 0)}
                icon="solar:import-broken"
                variant="info"
              />
            </Col>
            <Col xs={6} md={3}>
              <KpiStat
                label="Billed to Date"
                value={formatAmount(wip.amount_billed_to_date || 0)}
                icon="solar:bill-check-broken"
                variant="secondary"
              />
            </Col>
            <Col xs={6} md={3}>
              <KpiStat
                label={net >= 0 ? 'Underbilled' : 'Overbilled'}
                value={formatAmount(Math.abs(net))}
                icon="solar:scale-broken"
                variant={net >= 0 ? 'success' : 'danger'}
              />
            </Col>
          </Row>
          {wip.gl_reconciliation?.last_run_no && (
            <div className="text-muted small mt-2">
              Reconciled against POC run {wip.gl_reconciliation.last_run_no}.
            </div>
          )}
        </>
      )}
    </>
  )
}

export default ConstructionTab
