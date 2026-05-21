'use client'

import { Button, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetFuelLogFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  assetOptions = [],
  fuelTypeOptions = [],
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreateLog,
  onOpenHistory,
}) => {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          {/* Company dropdown */}
          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Company"
              required
              options={companyOptions}
              value={company}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select company..."
              showIcon={false}
            />
          </Col>

          {/* Asset filter dropdown */}
          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Asset"
              options={assetOptions}
              value={filters.asset_id}
              onChange={(e) => onFilterChange('asset_id', e.target.value)}
              placeholder="Select asset..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Fuel Type filter dropdown */}
          <Col xs={12} md={2}>
            <UniversalSearchableDropdown
              label="Fuel Type"
              options={fuelTypeOptions}
              value={filters.fuel_type}
              onChange={(e) => onFilterChange('fuel_type', e.target.value)}
              placeholder="Select fuel type..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Date From picker */}
          <Col xs={6} md={2}>
            <Form.Group>
              <Form.Label className="fs-13 text-dark fw-medium">Date From</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_from || ''}
                onChange={(e) => onFilterChange('date_from', e.target.value)}
                disabled={!company}
              />
            </Form.Group>
          </Col>

          {/* Date To picker */}
          <Col xs={6} md={2}>
            <Form.Group>
              <Form.Label className="fs-13 text-dark fw-medium">Date To</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_to || ''}
                onChange={(e) => onFilterChange('date_to', e.target.value)}
                disabled={!company}
              />
            </Form.Group>
          </Col>
        </Row>

        <Row className="mt-1 g-2">
          <Col xs={12} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={!canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>

            {canCreate && (
              <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreateLog} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Fuel Log
              </Button>
            )}

            {canAuditViewModel && (
              <Button variant="secondary" size="sm" className="text-nowrap" onClick={onOpenHistory}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetFuelLogFilters
