import React from 'react'
import { Button, Card, Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const MessFoodingHeaderFilters = ({
  companyOptions = [],
  company,
  onCompanyChange,
  messFoodingOptions = [],
  messFooding,
  onMessFoodingChange,
  payPeriodOptions = [],
  payPeriod,
  onPayPeriodChange,
  onResetFilter,
  canResetFilter,
  canCreate,
  onCreateRecord,
}) => {
  return (
    <Card className="mb-3">
      <Card.Body className="py-2">
        <Row className="align-items-end g-2">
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
              label="Mess Fooding Setup"
              options={messFoodingOptions}
              value={messFooding}
              onChange={(e) => onMessFoodingChange(e.target.value)}
              placeholder="Select Setup"
              showIcon={false}
              disabled={!company}
            />
          </Col>
          <Col md={4}>
            <UniversalSearchableDropdown
              label="Pay Period"
              options={payPeriodOptions}
              value={payPeriod}
              onChange={(e) => onPayPeriodChange(e.target.value)}
              placeholder="Select Period"
              showIcon={false}
              disabled={!company}
            />
          </Col>
        </Row>

        <Row className="mt-1 g-2">
          <Col xs={12} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
            <Button variant="light" size="sm" onClick={onResetFilter} disabled={!canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canCreate && (
              <Button variant="primary" size="sm" onClick={onCreateRecord} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Header
              </Button>
            )}
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}

export default MessFoodingHeaderFilters
