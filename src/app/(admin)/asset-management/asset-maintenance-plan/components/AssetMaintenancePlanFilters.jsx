'use client'

import { Button, Card, CardBody, Col, Form, InputGroup, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetMaintenancePlanFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  assetOptions = [],
  statusOptions = [],
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreatePlan,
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

          {/* Status filter dropdown */}
          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Status"
              options={statusOptions}
              value={filters.status}
              onChange={(e) => onFilterChange('status', e.target.value)}
              placeholder="Select status..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Active filter dropdown */}
          <Col xs={12} md={3}>
            <Form.Group>
              <Form.Label className="fs-13 text-dark fw-medium">Active State</Form.Label>
              <Form.Select
                value={filters.active || ''}
                onChange={(e) => onFilterChange('active', e.target.value)}
                disabled={!company}
              >
                <option value="">All Plans</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>

        <Row className="mt-1 g-2">
          <Col xs={12} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={!canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>

            {canCreate && (
              <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreatePlan} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Plan
              </Button>
            )}

            {canAuditViewModel && (
              <Button variant="secondary" size="sm" className="text-nowrap" onClick={onOpenHistory}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> Model History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetMaintenancePlanFilters
