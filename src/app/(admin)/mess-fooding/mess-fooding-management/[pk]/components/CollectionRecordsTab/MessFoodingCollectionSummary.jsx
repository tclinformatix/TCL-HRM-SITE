import React from 'react'
import { Card, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const SummaryCard = ({ title, value, icon, color, onClick }) => (
  <Card 
    className={`h-100 shadow-none border ${onClick ? 'cursor-pointer' : ''}`} 
    onClick={onClick}
    style={onClick ? { transition: 'all 0.2s ease-in-out' } : {}}
  >
    <Card.Body className="p-3">
      <div className="d-flex align-items-center justify-content-between">
        <div>
          <p className="text-muted mb-1 fs-13 fw-medium">{title}</p>
          <h4 className={`mb-0 text-${color}`}>৳ {Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h4>
        </div>
        <div className={`avatar-md bg-soft-${color} text-${color} rounded-circle d-flex align-items-center justify-content-center`}>
          <IconifyIcon icon={icon} fontSize={24} />
        </div>
      </div>
    </Card.Body>
    {onClick && (
      <style jsx>{`
        .cursor-pointer:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.05) !important;
          border-color: var(--bs-${color}) !important;
        }
      `}</style>
    )}
  </Card>
)

/**
 * "Collectable" and "collected" are different numbers, and this used to show only the first.
 *
 * The debited total is what the sheet charged. What payroll actually withheld is smaller
 * whenever a salary could not cover the deduction — and it is the withheld figure the
 * accrual voucher credits, so it is the one that ties to accounting. Showing them side by
 * side is the whole point: the gap is money still owed, and it was invisible before.
 */
const MessFoodingCollectionSummary = ({
  credited = 0, debited = 0, collected = 0, onShowDisbursementSummary,
}) => {
  const remaining = Number(credited) - Number(debited)
  const outstanding = Number(debited) - Number(collected)

  return (
    <Row className="mb-3 g-2">
      <Col md={3}>
        <SummaryCard
          title="Total Disbursed"
          value={credited}
          icon="solar:wallet-money-broken"
          color="danger"
          onClick={onShowDisbursementSummary}
        />
      </Col>
      <Col md={3}>
        <SummaryCard
          title="Total Collectable From Payroll Deduction"
          value={debited}
          icon="solar:card-transfer-broken"
          color="success"
        />
      </Col>
      <Col md={3}>
        <SummaryCard
          // Warning rather than success while anything is still uncollected: an approved
          // payroll that could not take the full charge is exactly what this card exists to
          // surface, and a green figure would read as "all of it came in".
          title="Actually Collected By Payroll"
          value={collected}
          icon="solar:check-circle-broken"
          color={outstanding > 0 ? 'warning' : 'success'}
        />
      </Col>
      <Col md={3}>
        <SummaryCard
          title="Net Balance"
          value={remaining}
          icon="solar:safe-2-broken"
          color="primary"
        />
      </Col>
    </Row>
  )
}

export default MessFoodingCollectionSummary
