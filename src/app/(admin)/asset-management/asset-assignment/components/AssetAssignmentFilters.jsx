'use client'

import { Button, Card, CardBody, Col, Row, Form } from 'react-bootstrap'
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
  requestOptions = [],
  request = '',
  onRequestChange,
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
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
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

          <Col xs={12} sm={6} lg={2}>
            <UniversalSearchableDropdown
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

          <Col xs={12} sm={6} lg={2}>
            <UniversalSearchableDropdown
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

          <Col xs={12} sm={6} lg={2}>
            <UniversalSearchableDropdown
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

          <Col xs={12} sm={6} lg={3} className="d-flex flex-wrap justify-content-lg-end justify-content-center gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={disabled || !canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canCreate && typeof onCreateAssignment === 'function' && (
              <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreateAssignment} disabled={disabled || !company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add Assignment
              </Button>
            )}
            {canAuditViewModel && typeof onOpenHistory === 'function' && (
              <Button variant="secondary" size="sm" className="text-nowrap" onClick={onOpenHistory} disabled={disabled}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>

        <Row className="align-items-end g-2 mt-2">
          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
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

          <Col xs={12} sm={6} lg={3}>
            <UniversalSearchableDropdown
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

          <Col xs={12} sm={6} lg={2}>
            <UniversalSearchableDropdown
              label="Request"
              options={requestOptions}
              value={request}
              onChange={(e) => onRequestChange(e.target.value)}
              placeholder="All requests..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
              compact
            />
          </Col>

          <Col xs={12} sm={6} lg={2}>
            <Form.Group>
              <Form.Label className="small mb-1">Assigned From</Form.Label>
              <Form.Control
                type="date"
                value={assignedFrom || ''}
                onChange={(e) => onAssignedFromChange?.(e.target.value)}
                disabled={disabled || !company}
              />
            </Form.Group>
          </Col>

          <Col xs={12} sm={6} lg={2}>
            <Form.Group>
              <Form.Label className="small mb-1">Assigned To</Form.Label>
              <Form.Control
                type="date"
                value={assignedTo || ''}
                onChange={(e) => onAssignedToChange?.(e.target.value)}
                disabled={disabled || !company}
              />
            </Form.Group>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetAssignmentFilters
