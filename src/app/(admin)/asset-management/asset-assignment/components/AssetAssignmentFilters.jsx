import React, { useMemo } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Row, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

function AssetAssignmentFilters({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  status = '',
  onStatusChange,
  assetOptions = [],
  asset = '',
  onAssetChange,
  operatorOptions = [],
  operator = '',
  onOperatorChange,
  locationOptions = [],
  location = '',
  onLocationChange,
  projectOptions = [],
  project = '',
  onProjectChange,
  assignedFrom = '',
  assignedTo = '',
  onAssignedFromChange,
  onAssignedToChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreateAssignment,
  onOpenHistory,
  disabled = false,
}) {
  const activeFilterCount = useMemo(() => {
    return [status, asset, operator, location, project, assignedFrom, assignedTo].filter(Boolean).length
  }, [status, asset, operator, location, project, assignedFrom, assignedTo])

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
          <Col xs={12} sm={6} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Company"
              required
              options={companyOptions}
              value={company}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select company..."
              showIcon={false}
              disabled={disabled}
            />
          </Col>

          <Col xs={12} sm={6} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Status"
              options={statusOptions}
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              placeholder="All Statuses..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
              compact
            />
          </Col>

          <Col xs={12} sm={6} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Asset"
              options={assetOptions}
              value={asset}
              onChange={(e) => onAssetChange(e.target.value)}
              placeholder="All assets..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
              compact
            />
          </Col>

          <Col xs={12} sm={6} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Operator"
              options={operatorOptions}
              value={operator}
              onChange={(e) => onOperatorChange(e.target.value)}
              placeholder="All operators..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
              compact
            />
          </Col>

          <Col xs={12} sm={6} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Location"
              options={locationOptions}
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
              placeholder="All locations..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
              compact
            />
          </Col>

          <Col xs={12} sm={6} lg={4} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Project"
              options={projectOptions}
              value={project}
              onChange={(e) => onProjectChange(e.target.value)}
              placeholder="All projects..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
              compact
            />
          </Col>

          <Col xs={12} sm={6} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Assigned From</Form.Label>
              <Form.Control
                type="date"
                value={assignedFrom || ''}
                onChange={(e) => onAssignedFromChange?.(e.target.value)}
                disabled={disabled || !company}
                style={{ height: 38 }}
              />
            </div>
          </Col>

          <Col xs={12} sm={6} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Assigned To</Form.Label>
              <Form.Control
                type="date"
                value={assignedTo || ''}
                onChange={(e) => onAssignedToChange?.(e.target.value)}
                disabled={disabled || !company}
                style={{ height: 38 }}
              />
            </div>
          </Col>
        </Row>

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && typeof onCreateAssignment === 'function' && (
              <Button
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onCreateAssignment}
                disabled={disabled || !company}
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Add Assignment
              </Button>
            )}

            <Button
              variant="outline-secondary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onResetFilter}
              disabled={disabled || !canResetFilter}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </Button>

            {canAuditViewModel && typeof onOpenHistory === 'function' && (
              <Button
                variant="secondary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onOpenHistory}
                disabled={disabled}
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

export default AssetAssignmentFilters
