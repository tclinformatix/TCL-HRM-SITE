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
}) => {
  const activeFilterCount = useMemo(
    () =>
      Object.entries(filters).filter(
        ([k, v]) => k !== 'search' && v !== '' && v !== null && v !== undefined,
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
          <div className="d-flex gap-2">
            {hasActiveFilters && (
              <Button variant="outline-secondary" size="sm" onClick={onClearFilters}>
                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                Clear
              </Button>
            )}
            {canAuditViewModel && (
              <Button variant="secondary" size="sm" onClick={onOpenHistory}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                History
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardBody className="py-2">
        <Row className="g-2 align-items-stretch">
          {/* Project */}
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={projectOptions}
              value={filters.project}
              label="Project"
              onChange={(e) => onFilterChange('project', e.target.value)}
              placeholder="All projects"
              showIcon={false}
            />
          </Col>

          {/* Status */}
          <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={REQUISITION_STATUSES}
              value={filters.status}
              label="Status"
              onChange={(e) => onFilterChange('status', e.target.value)}
              placeholder="All statuses"
              showIcon={false}
            />
          </Col>

          {/* Priority */}
          <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={PRIORITY_OPTIONS}
              value={filters.priority}
              label="Priority"
              onChange={(e) => onFilterChange('priority', e.target.value)}
              placeholder="All priorities"
              showIcon={false}
            />
          </Col>

          {/* Creator */}
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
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
          <Col xs={6} sm={6} md={2} lg={1} className="d-flex">
            <div className="w-100 d-flex flex-column h-100">
              <Form.Label>Date From</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_from}
                onChange={(e) => onFilterChange('date_from', e.target.value)}
                style={{ minHeight: 42 }}
              />
            </div>
          </Col>

          {/* Date To */}
          <Col xs={6} sm={6} md={2} lg={1} className="d-flex">
            <div className="w-100 d-flex flex-column h-100">
              <Form.Label>Date To</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_to}
                onChange={(e) => onFilterChange('date_to', e.target.value)}
                style={{ minHeight: 42 }}
              />
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default RequisitionFilters
