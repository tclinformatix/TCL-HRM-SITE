'use client'

import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmoothCollapse from '@/components/ui/SmoothCollapse'

const AssetMaintenancePlanStats = ({
  totalPlans = 0,
  activePlans = 0,
  inactivePlans = 0,
  loading = false,
  isOpen = true,
  onClose,
}) => {
  return (
    <SmoothCollapse in={isOpen}>
      <Card className="mb-3 border border-light-subtle rounded-3 shadow-none">
      {onClose && (
        <Card.Header className="d-flex justify-content-between align-items-center py-2 px-3 bg-transparent border-bottom">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:chart-2-bold" className="text-primary fs-18" />
            <span className="fw-semibold text-dark fs-14">Maintenance Plan Analytics</span>
          </div>
          <button
            type="button"
            className="btn btn-link p-1 text-muted hover-danger text-decoration-none d-flex align-items-center"
            onClick={onClose}
            title="Close Analytics"
          >
            <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
          </button>
        </Card.Header>
      )}
      <CardBody className="py-2 px-3">
        <Row className="align-items-center">
          {/* Total Plans */}
          <Col xs={12} sm={4} className="py-2 border-end border-light-subtle">
            <div className="d-flex align-items-center">
              <div
                className="avatar-sm bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: '40px', height: '40px' }}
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
                style={{ width: '40px', height: '40px' }}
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
                style={{ width: '40px', height: '40px' }}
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
    </SmoothCollapse>
  )
}

export default AssetMaintenancePlanStats
