import React from 'react'
import { Button, Card, Col, Row, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const MessFoodingDisbursementFilters = ({
  companyOptions = [],
  company,
  onCompanyChange,
  payPeriodOptions = [],
  payPeriod,
  onPayPeriodChange,
  headerOptions = [],
  header,
  onHeaderChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onResetFilter,
  canResetFilter,
  canCreate,
  onCreateRecord,
  headerStatus,
}) => {
  return (
    <Card className="mb-3">
      <Card.Body className="py-2">
        <Row className="align-items-end g-2">
          <Col md={3}>
            <UniversalSearchableDropdown
              label="Company"
              options={companyOptions}
              value={company}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
              showIcon={false}
            />
          </Col>
          <Col md={3}>
            <UniversalSearchableDropdown
              label="Pay Period"
              required
              options={payPeriodOptions}
              value={payPeriod}
              onChange={(e) => onPayPeriodChange(e.target.value)}
              placeholder="Select Pay Period"
              showIcon={false}
              disabled={!company}
            />
          </Col>
          <Col md={3}>
            <div className="d-flex align-items-center gap-2">
              <div className="flex-grow-1">
                <UniversalSearchableDropdown
                  label="Mess Fooding Header"
                  options={headerOptions}
                  value={header}
                  onChange={(e) => onHeaderChange(e.target.value)}
                  placeholder="Select Header"
                  showIcon={false}
                  disabled={!company}
                />
              </div>
              {header && headerStatus && (
                <div style={{ marginTop: '22px' }}>
                  <span
                    className={`badge bg-soft-${headerStatus === 'Draft' ? 'warning' : headerStatus === 'Submitted' ? 'info' : 'success'} text-${headerStatus === 'Draft' ? 'warning' : headerStatus === 'Submitted' ? 'info' : 'success'} border border-${headerStatus === 'Draft' ? 'warning' : headerStatus === 'Submitted' ? 'info' : 'success'} rounded-pill px-2 py-1`}
                  >
                    {headerStatus}
                  </span>
                </div>
              )}
            </div>
          </Col>
          <Col md={3}>
            <Row className="g-2">
              <Col xs={6}>
                <Form.Group>
                  <Form.Label className="fs-12 fw-bold text-muted mb-1 text-uppercase">Start Date</Form.Label>
                  <Form.Control
                    type="date"
                    size="sm"
                    value={startDate}
                    onChange={(e) => onStartDateChange(e.target.value)}
                  />
                </Form.Group>
              </Col>
              <Col xs={6}>
                <Form.Group>
                  <Form.Label className="fs-12 fw-bold text-muted mb-1 text-uppercase">End Date</Form.Label>
                  <Form.Control
                    type="date"
                    size="sm"
                    value={endDate}
                    onChange={(e) => onEndDateChange(e.target.value)}
                    min={startDate}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Col>
        </Row>

        <Row className="mt-1 g-2">
          <Col xs={12} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
            <Button variant="light" size="sm" onClick={onResetFilter} disabled={!canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canCreate && (
              <Button variant="primary" size="sm" onClick={onCreateRecord} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Disbursement
              </Button>
            )}
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}

export default MessFoodingDisbursementFilters
