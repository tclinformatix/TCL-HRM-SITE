import React from 'react'
import { Button, Card, Col, Row, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const MessFoodingDebitedFilters = ({
  companyOptions = [],
  company,
  onCompanyChange,
  payPeriodOptions = [],
  payPeriod,
  onPayPeriodChange,
  headerOptions = [],
  header,
  onHeaderChange,
  employeeOptions = [],
  employee,
  onEmployeeChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onResetFilter,
  canResetFilter,
  canCreate,
  onCreateRecord,
}) => {
  return (
    <Card className="mb-3">
      <Card.Body className="py-2">
        <Row className="align-items-end g-2 mb-2">
          <Col md={4}>
            <UniversalSearchableDropdown
              label="Company"
              options={companyOptions}
              value={company}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
              showIcon={false}
            />
          </Col>
          <Col md={4}>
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
          <Col md={4}>
            <UniversalSearchableDropdown
              label="Mess Fooding Header"
              options={headerOptions}
              value={header}
              onChange={(e) => onHeaderChange(e.target.value)}
              placeholder="Select Header"
              showIcon={false}
              disabled={!company}
            />
          </Col>
        </Row>

        <Row className="align-items-end g-2">
          <Col md={4}>
            <UniversalSearchableDropdown
              label="Employee"
              options={employeeOptions}
              value={employee}
              onChange={(e) => onEmployeeChange(e.target.value)}
              placeholder="Select Employee"
              showIcon={false}
              disabled={!company}
            />
          </Col>
          <Col md={4}>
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
          <Col md={4} className="d-flex justify-content-end gap-2 pb-1">
            <Button variant="light" size="sm" onClick={onResetFilter} disabled={!canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canCreate && (
              <Button variant="primary" size="sm" onClick={onCreateRecord} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Debit
              </Button>
            )}
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}

export default MessFoodingDebitedFilters
