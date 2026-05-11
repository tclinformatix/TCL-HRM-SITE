import React from 'react'
import { Card, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const SummaryCard = ({ title, value, icon, color }) => (
  <Card className="h-100 shadow-none border">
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
  </Card>
)

const MessFoodingDebitedSummary = ({ credited = 0, debited = 0 }) => {
  const remaining = Number(credited) - Number(debited)
  const remainingColor = remaining < 0 ? 'danger' : 'success'

  return (
    <Row className="mb-3 g-2">
      <Col md={4}>
        <SummaryCard 
          title="Total Credited" 
          value={credited} 
          icon="solar:wallet-money-broken" 
          color="primary" 
        />
      </Col>
      <Col md={4}>
        <SummaryCard 
          title="Total Debited" 
          value={debited} 
          icon="solar:card-transfer-broken" 
          color="warning" 
        />
      </Col>
      <Col md={4}>
        <SummaryCard 
          title="Remaining Balance" 
          value={remaining} 
          icon="solar:mask-h-broken" 
          color={remainingColor} 
        />
      </Col>
    </Row>
  )
}

export default MessFoodingDebitedSummary
