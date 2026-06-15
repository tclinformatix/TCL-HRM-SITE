import React, { useMemo } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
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
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  return (
    <Card className="mb-3 border">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-medium d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:filter-broken" className="fs-16" />
            Filters
            {activeFilterCount > 0 && (
              <Badge bg="primary" pill>
                {activeFilterCount}
              </Badge>
            )}
          </span>
        </div>
      </CardHeader>
      <CardBody className="py-2">
        <Row className="g-2 align-items-stretch">
          {/* Company dropdown */}
          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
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
          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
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
          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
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
          <Col xs={12} sm={6} md={3} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Active State</Form.Label>
              <Form.Select
                value={filters.active || ''}
                onChange={(e) => onFilterChange('active', e.target.value)}
                disabled={!company}
                style={{ height: 38 }}
              >
                <option value="">All Plans</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </Form.Select>
            </div>
          </Col>
        </Row>

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <Button
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onCreatePlan}
                disabled={!company}
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Plan
              </Button>
            )}

            <Button
              variant="outline-secondary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onResetFilter}
              disabled={!canResetFilter}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </Button>

            {canAuditViewModel && (
              <Button
                variant="secondary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onOpenHistory}
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetMaintenancePlanFilters
