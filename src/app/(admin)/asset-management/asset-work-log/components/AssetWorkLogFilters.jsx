import React, { useMemo } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetWorkLogFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  assetOptions = [],
  projectOptions = [],
  operatorOptions = [],
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreateLog,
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

          {/* Project filter dropdown */}
          <Col xs={12} sm={6} md={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Project"
              options={projectOptions}
              value={filters.project_id}
              onChange={(e) => onFilterChange('project_id', e.target.value)}
              placeholder="Select project..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Operator filter dropdown */}
          <Col xs={12} sm={6} md={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Operator"
              options={operatorOptions}
              value={filters.operator_id}
              onChange={(e) => onFilterChange('operator_id', e.target.value)}
              placeholder="Select operator..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Date From picker */}
          <Col xs={6} sm={6} md={1} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Date From</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_from || ''}
                onChange={(e) => onFilterChange('date_from', e.target.value)}
                disabled={!company}
                style={{ height: 38 }}
              />
            </div>
          </Col>

          {/* Date To picker */}
          <Col xs={6} sm={6} md={1} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Date To</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_to || ''}
                onChange={(e) => onFilterChange('date_to', e.target.value)}
                disabled={!company}
                style={{ height: 38 }}
              />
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
                onClick={onCreateLog}
                disabled={!company}
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Work Log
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

export default AssetWorkLogFilters
