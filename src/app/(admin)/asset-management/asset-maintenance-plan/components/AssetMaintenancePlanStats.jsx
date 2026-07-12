'use client'

import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const AssetMaintenancePlanStats = ({
  totalPlans = 0,
  activePlans = 0,
  inactivePlans = 0,
  loading = false,
}) => {
  return (
    <Card className="mb-3 border border-light-subtle rounded-3 shadow-none">
      <CardBody className="py-2 px-3">
        <Row className="align-items-center">
          {/* Total Plans */}
          <Col xs={12} sm={4} className="py-2 border-end border-light-subtle">
            <div className="d-flex align-items-center">
              <div
                className="avatar-sm bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
 width: '40px',
height: '40px' 
}}
              >
                <IconifyIcon icon="solar:notes-broken" className="fs-20" />
              </div>
              <div className="ms-3">
                <span className="text-muted fs-11 text-uppercase fw-semibold tracking-wider d-block">
                  Total Plans
                </span>
                <h4 className="mb-0 font-monospace fw-bold text-dark fs-18 mt-1">
                  {loading ? '...' : totalPlans}
                </h4>
              </div>
            </div>
          </Col>

          {/* Active Plans */}
          <Col xs={12} sm={4} className="py-2 border-end border-light-subtle ps-sm-4">
            <div className="d-flex align-items-center">
              <div
                className="avatar-sm bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
 width: '40px',
height: '40px' 
}}
              >
                <IconifyIcon icon="solar:play-circle-broken" className="fs-20" />
              </div>
              <div className="ms-3">
                <span className="text-muted fs-11 text-uppercase fw-semibold tracking-wider d-block">
                  Active Plans
                </span>
                <h4 className="mb-0 font-monospace fw-bold text-dark fs-18 mt-1">
                  {loading ? '...' : activePlans}
                </h4>
              </div>
            </div>
          </Col>

          {/* Inactive Plans */}
          <Col xs={12} sm={4} className="py-2 ps-sm-4">
            <div className="d-flex align-items-center">
              <div
                className="avatar-sm bg-danger bg-opacity-10 text-danger rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
 width: '40px',
height: '40px' 
}}
              >
                <IconifyIcon icon="solar:stop-circle-broken" className="fs-20" />
              </div>
              <div className="ms-3">
                <span className="text-muted fs-11 text-uppercase fw-semibold tracking-wider d-block">
                  Inactive Plans
                </span>
                <h4 className="mb-0 font-monospace fw-bold text-dark fs-18 mt-1">
                  {loading ? '...' : inactivePlans}
                </h4>
              </div>
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetMaintenancePlanStats
