'use client'

import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmoothCollapse from '@/components/ui/SmoothCollapse'

const AssetWorkLogStats = ({
  grandTotalHours = 0,
  filteredTotalHours = 0,
  loading = false,
  isOpen = true,
  onClose,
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
    <SmoothCollapse in={isOpen}>
      <Card className="mb-3 border border-light-subtle rounded-3 shadow-none">
      {onClose && (
        <Card.Header className="d-flex justify-content-between align-items-center py-2 px-3 bg-transparent border-bottom">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:chart-2-bold" className="text-primary fs-18" />
            <span className="fw-semibold text-dark fs-14">Work Log Hours Analytics</span>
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
          {/* Grand Total Hours Column */}
          <Col xs={12} sm={6} className="py-2 border-end border-light-subtle">
            <div className="d-flex align-items-center">
              <div
                className="avatar-sm bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: '40px', height: '40px' }}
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
                style={{ width: '40px', height: '40px' }}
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
    </SmoothCollapse>
  )
}

export default AssetWorkLogStats
