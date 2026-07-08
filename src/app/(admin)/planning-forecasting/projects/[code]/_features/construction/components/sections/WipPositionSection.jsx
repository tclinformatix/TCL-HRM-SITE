'use client'

import { Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import KpiStat from '@/components/planning/KpiStat'

const WipPositionSection = ({ wip }) => {
  if (!wip) return null

  const net = Number(wip.over_under_billed) || 0

  return (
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
  )
}

export default WipPositionSection
