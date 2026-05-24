import { useMemo } from 'react'
import { Button, Badge, Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { REQUISITION_STATUSES, PRIORITY_OPTIONS } from '../utils/helper'

/**
 * RequisitionFilters
 *
 * Renders the filter card with dropdowns for project, status, priority,
 * creator, date range, plus Clear and History action buttons.
 */
const RequisitionFilters = ({
  filters,
  onFilterChange,
  onClearFilters,
  projectOptions,
  creatorOptions,
  canAuditViewModel,
  onOpenHistory,
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  priorityOptions = [],
  canCreate = false,
  onCreateRequisition,
  createLabel = 'Create Requisition',
}) => {
  const activeFilterCount = useMemo(
    () =>
      Object.entries(filters).filter(
        ([k, v]) => k !== 'search' && k !== 'company' && v !== '' && v !== null && v !== undefined,
      ).length,
    [filters],
  )

  const hasActiveFilters = activeFilterCount > 0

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
          {/* Company */}
          <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={companyOptions}
              value={company}
              label="Company"
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
              showIcon={false}
            />
          </Col>

          {/* Project */}
          <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={projectOptions}
              value={filters.project}
              label="Project"
              onChange={(e) => onFilterChange('project', e.target.value)}
              placeholder="All projects"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Status */}
          <Col xs={12} sm={6} md={2} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={statusOptions}
              value={filters.status}
              label="Status"
              onChange={(e) => onFilterChange('status', e.target.value)}
              placeholder="All statuses"
              showIcon={false}
            />
          </Col>

          {/* Priority */}
          <Col xs={12} sm={6} md={2} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={priorityOptions}
              value={filters.priority}
              label="Priority"
              onChange={(e) => onFilterChange('priority', e.target.value)}
              placeholder="All priorities"
              showIcon={false}
            />
          </Col>

          {/* Creator */}
          <Col xs={12} sm={6} md={2} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={creatorOptions}
              value={filters.created_by}
              label="Created By"
              onChange={(e) => onFilterChange('created_by', e.target.value)}
              placeholder="All creators"
              showIcon={false}
            />
          </Col>

          {/* Date From */}
          <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Date From</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_from}
                onChange={(e) => onFilterChange('date_from', e.target.value)}
                style={{ height: 38 }}
              />
            </div>
          </Col>

          {/* Date To */}
          <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Date To</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_to}
                onChange={(e) => onFilterChange('date_to', e.target.value)}
                style={{ height: 38 }}
              />
            </div>
          </Col>

          {/* Action Buttons */}
          <Col className="d-flex align-items-end justify-content-end gap-2 pb-1">
            {canCreate && (
              <Button variant="primary" size="sm" onClick={onCreateRequisition} className="d-inline-flex align-items-center gap-1" style={{ whiteSpace: 'nowrap' }}>
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                {createLabel}
              </Button>
            )}
            <Button variant="outline-secondary" size="sm" onClick={onClearFilters} style={{ height: 38 }} className="d-inline-flex align-items-center">
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canAuditViewModel && (
              <Button variant="secondary" size="sm" onClick={onOpenHistory} style={{ height: 38 }} className="d-inline-flex align-items-center">
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default RequisitionFilters
