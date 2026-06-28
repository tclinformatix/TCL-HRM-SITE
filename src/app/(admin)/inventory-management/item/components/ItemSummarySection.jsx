import React from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ItemSummarySection = () => {
  return (
    <Row className="mb-4">
      {/* Total Items Card */}
      <Col xs={12} sm={6} lg={3} className="mb-3">
        <Card className="shadow-sm border-0 h-100" style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(59, 130, 246, 0.02) 100%)' }}>
          <CardBody className="d-flex align-items-center gap-3 p-3">
            <div className="rounded-3 p-3 bg-soft-primary text-primary d-flex align-items-center justify-content-center">
              <IconifyIcon icon="solar:box-broken" className="fs-24" />
            </div>
            <div>
              <span className="text-muted fs-12 d-block fw-medium">Total Items</span>
              <span className="fs-20 fw-bold d-block text-dark mt-1">1,248</span>
              <span className="text-success fs-11 fw-semibold d-flex align-items-center gap-1 mt-1">
                <IconifyIcon icon="solar:arrow-up-linear" /> +12% this month
              </span>
            </div>
          </CardBody>
        </Card>
      </Col>

      {/* Stock Items Card */}
      <Col xs={12} sm={6} lg={3} className="mb-3">
        <Card className="shadow-sm border-0 h-100" style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(16, 185, 129, 0.02) 100%)' }}>
          <CardBody className="d-flex align-items-center gap-3 p-3">
            <div className="rounded-3 p-3 bg-soft-success text-success d-flex align-items-center justify-content-center">
              <IconifyIcon icon="solar:archive-check-broken" className="fs-24" />
            </div>
            <div>
              <span className="text-muted fs-12 d-block fw-medium">Stock Items</span>
              <span className="fs-20 fw-bold d-block text-dark mt-1">842</span>
              <span className="text-success fs-11 fw-semibold d-flex align-items-center gap-1 mt-1">
                <IconifyIcon icon="solar:arrow-up-linear" /> 67.4% of total
              </span>
            </div>
          </CardBody>
        </Card>
      </Col>

      {/* Service Items Card */}
      <Col xs={12} sm={6} lg={3} className="mb-3">
        <Card className="shadow-sm border-0 h-100" style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.05) 0%, rgba(245, 158, 11, 0.02) 100%)' }}>
          <CardBody className="d-flex align-items-center gap-3 p-3">
            <div className="rounded-3 p-3 bg-soft-warning text-warning d-flex align-items-center justify-content-center">
              <IconifyIcon icon="solar:bolt-circle-broken" className="fs-24" />
            </div>
            <div>
              <span className="text-muted fs-12 d-block fw-medium">Service Items</span>
              <span className="fs-20 fw-bold d-block text-dark mt-1">406</span>
              <span className="text-muted fs-11 fw-semibold d-flex align-items-center gap-1 mt-1">
                32.6% of total
              </span>
            </div>
          </CardBody>
        </Card>
      </Col>

      {/* Active Items Card */}
      <Col xs={12} sm={6} lg={3} className="mb-3">
        <Card className="shadow-sm border-0 h-100" style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(99, 102, 241, 0.02) 100%)' }}>
          <CardBody className="d-flex align-items-center gap-3 p-3">
            <div className="rounded-3 p-3 bg-soft-indigo text-indigo d-flex align-items-center justify-content-center">
              <IconifyIcon icon="solar:shield-check-broken" className="fs-24" />
            </div>
            <div>
              <span className="text-muted fs-12 d-block fw-medium">Active Status</span>
              <span className="fs-20 fw-bold d-block text-dark mt-1">1,192</span>
              <span className="text-success fs-11 fw-semibold d-flex align-items-center gap-1 mt-1">
                95.5% active rate
              </span>
            </div>
          </CardBody>
        </Card>
      </Col>

      {/* Secondary Row: Quick Distribution stats and alerts */}
      <Col xs={12} md={6} className="mb-3">
        <Card className="shadow-sm border-0 h-100">
          <CardBody className="p-3">
            <h6 className="fs-14 fw-bold text-dark mb-3 d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:pie-chart-2-broken" className="text-primary" /> Category Distribution
            </h6>
            <div className="d-flex flex-column gap-2">
              <div>
                <div className="d-flex justify-content-between fs-12 fw-medium mb-1">
                  <span>Raw Materials</span>
                  <span className="text-muted">45% (561 items)</span>
                </div>
                <div className="progress" style={{ height: 6 }}>
                  <div className="progress-bar bg-primary" role="progressbar" style={{ width: '45%' }} aria-valuenow="45" aria-valuemin="0" aria-valuemax="100"></div>
                </div>
              </div>
              <div>
                <div className="d-flex justify-content-between fs-12 fw-medium mb-1">
                  <span>Spare Parts</span>
                  <span className="text-muted">25% (312 items)</span>
                </div>
                <div className="progress" style={{ height: 6 }}>
                  <div className="progress-bar bg-success" role="progressbar" style={{ width: '25%' }} aria-valuenow="25" aria-valuemin="0" aria-valuemax="100"></div>
                </div>
              </div>
              <div>
                <div className="d-flex justify-content-between fs-12 fw-medium mb-1">
                  <span>Finished Goods</span>
                  <span className="text-muted">18% (225 items)</span>
                </div>
                <div className="progress" style={{ height: 6 }}>
                  <div className="progress-bar bg-warning" role="progressbar" style={{ width: '18%' }} aria-valuenow="18" aria-valuemin="0" aria-valuemax="100"></div>
                </div>
              </div>
              <div>
                <div className="d-flex justify-content-between fs-12 fw-medium mb-1">
                  <span>Office Supplies</span>
                  <span className="text-muted">12% (150 items)</span>
                </div>
                <div className="progress" style={{ height: 6 }}>
                  <div className="progress-bar bg-info" role="progressbar" style={{ width: '12%' }} aria-valuenow="12" aria-valuemin="0" aria-valuemax="100"></div>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </Col>

      <Col xs={12} md={6} className="mb-3">
        <Card className="shadow-sm border-0 h-100">
          <CardBody className="p-3">
            <h6 className="fs-14 fw-bold text-dark mb-3 d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:bell-broken" className="text-danger" /> Critical Stock Alerts
            </h6>
            <div className="d-flex flex-column gap-2">
              <div className="p-2 rounded bg-soft-danger d-flex align-items-center justify-content-between">
                <div className="d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:danger-broken" className="text-danger fs-18" />
                  <div>
                    <span className="fs-12 fw-bold text-dark d-block">Steel Rebar 12mm</span>
                    <span className="fs-10 text-muted">Stock Level: 15 tons (Min: 50 tons)</span>
                  </div>
                </div>
                <span className="badge bg-danger text-white fs-10">Critical</span>
              </div>

              <div className="p-2 rounded bg-soft-warning d-flex align-items-center justify-content-between">
                <div className="d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:danger-broken" className="text-warning fs-18" />
                  <div>
                    <span className="fs-12 fw-bold text-dark d-block">Portland Cement Grade 43</span>
                    <span className="fs-10 text-muted">Stock Level: 120 bags (Min: 200 bags)</span>
                  </div>
                </div>
                <span className="badge bg-warning text-dark fs-10">Low Stock</span>
              </div>

              <div className="p-2 rounded bg-soft-warning d-flex align-items-center justify-content-between">
                <div className="d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:danger-broken" className="text-warning fs-18" />
                  <div>
                    <span className="fs-12 fw-bold text-dark d-block">Safety Helmets (Yellow)</span>
                    <span className="fs-10 text-muted">Stock Level: 45 units (Min: 80 units)</span>
                  </div>
                </div>
                <span className="badge bg-warning text-dark fs-10">Low Stock</span>
              </div>
            </div>
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default ItemSummarySection
