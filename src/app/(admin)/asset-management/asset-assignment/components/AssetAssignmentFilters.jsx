'use client'

import { Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

function AssetAssignmentFilters({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  status = '',
  onStatusChange,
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
          <Col xs={12} sm={6} lg={5}>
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

          <Col xs={12} lg={5} className="d-flex flex-wrap justify-content-lg-end justify-content-center gap-2 pb-1">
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
      </CardBody>
    </Card>
  )
}

export default AssetAssignmentFilters
