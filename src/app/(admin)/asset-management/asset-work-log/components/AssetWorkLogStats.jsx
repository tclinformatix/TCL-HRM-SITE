'use client'

import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const AssetWorkLogStats = ({
  grandTotalHours = 0,
  filteredTotalHours = 0,
  loading = false,
}) => {
  const formattedGrandTotal = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(grandTotalHours)

  const formattedFilteredTotal = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(filteredTotalHours)

  return (
    <Card className="mb-3 border border-light-subtle rounded-3 shadow-none">
      <CardBody className="py-2 px-3">
        <Row className="align-items-center">
          {/* Grand Total Hours Column */}
          <Col xs={12} sm={6} className="py-2 border-end border-light-subtle">
            <div className="d-flex align-items-center">
              <div
                className="avatar-sm bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
 width: '40px',
height: '40px' 
}}
              >
                <IconifyIcon icon="solar:clock-circle-broken" className="fs-20" />
              </div>
              <div className="ms-3">
                <span className="text-muted fs-11 text-uppercase fw-semibold tracking-wider d-block">
                  Grand Total Run Hours
                </span>
                <h4 className="mb-0 font-monospace fw-bold text-dark fs-18 mt-1">
                  {loading ? '...' : formattedGrandTotal}
                </h4>
              </div>
            </div>
          </Col>

          {/* Filtered Hours Column */}
          <Col xs={12} sm={6} className="py-2 ps-sm-4">
            <div className="d-flex align-items-center">
              <div
                className="avatar-sm bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
 width: '40px',
height: '40px' 
}}
              >
                <IconifyIcon icon="solar:hourglass-broken" className="fs-20" />
              </div>
              <div className="ms-3">
                <span className="text-muted fs-11 text-uppercase fw-semibold tracking-wider d-block">
                  Filtered Run Hours
                </span>
                <h4 className="mb-0 font-monospace fw-bold text-dark fs-18 mt-1">
                  {loading ? '...' : formattedFilteredTotal}
                </h4>
              </div>
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetWorkLogStats
