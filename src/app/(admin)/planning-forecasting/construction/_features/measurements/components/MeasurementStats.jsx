import React from 'react'
import { Row, Col } from 'react-bootstrap'
import KpiStat from '@/components/planning/KpiStat'
import { formatAmount } from '@/utils/numberFormatter'

const MeasurementStats = ({ progress, rows = [], activeFilters = {} }) => {
  if (!activeFilters.project_code || !progress) return null

  const overall = progress.overall_physical_pct
  const verifiedCount = rows.filter((r) => r.status === 'verified' || r.status === 'billed').length

  return (
    <Row className="g-2 mb-3 animate__animated animate__fadeIn">
      <Col xs={6} md={3}>
        <KpiStat
          label="Physical %"
          value={overall != null ? `${Number(overall).toFixed(1)}%` : '—'}
          icon="solar:ruler-broken"
          variant="primary"
        />
      </Col>
      <Col xs={6} md={3}>
        <KpiStat
          label="Measured Value"
          value={progress.total_earned_value != null ? formatAmount(progress.total_earned_value) : '—'}
          icon="solar:wallet-money-broken"
          variant="info"
        />
      </Col>
      <Col xs={6} md={3}>
        <KpiStat
          label="BOQ Lines"
          value={progress.lines?.length ?? '—'}
          icon="solar:list-broken"
          variant="secondary"
        />
      </Col>
      <Col xs={6} md={3}>
        <KpiStat
          label="Verified"
          value={verifiedCount}
          icon="solar:check-circle-broken"
          variant="success"
        />
      </Col>
    </Row>
  )
}

export default MeasurementStats
