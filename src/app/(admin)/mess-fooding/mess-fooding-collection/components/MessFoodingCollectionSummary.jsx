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
          <h4 className={`mb-0 text-${color}`}>৳ {Number(value).toLocaleString(undefined, {
 minimumFractionDigits: 2,
maximumFractionDigits: 2 
})}</h4>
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

const MessFoodingCollectionSummary = ({ credited = 0, debited = 0, onShowDisbursementSummary }) => {
  const remaining = Number(credited) - Number(debited)

  return (
    <Row className="mb-3 g-2">
      <Col md={4}>
        <SummaryCard 
          title="Total Disbursed" 
          value={credited} 
          icon="solar:wallet-money-broken" 
          color="danger" 
          onClick={onShowDisbursementSummary}
        />
      </Col>
      <Col md={4}>
        <SummaryCard 
          title="Total Collectable From Payroll Deduction" 
          value={debited} 
          icon="solar:card-transfer-broken" 
          color="success" 
        />
      </Col>
      <Col md={4}>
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
