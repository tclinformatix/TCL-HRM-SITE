import React from 'react'
import { Card, CardHeader, CardBody, Row, Col, Badge, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

export default function ChangeRequestFilters({
  filters,
  activeFilterCount,
  onFilterChange,
  onClearFilters,
  canCreate,
  onCreateClick,
  canAuditViewModel,
  onOpenHistory,
  statusOptions = [],
}) {
  return (
    <Card className="mb-3 border">
      <CardHeader className="py-2 border-bottom bg-transparent">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-semibold d-flex align-items-center gap-2 text-dark fs-13">
            <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
            Filters
            {activeFilterCount > 0 && (
              <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                {activeFilterCount}
              </Badge>
            )}
          </span>
        </div>
      </CardHeader>
      <CardBody className="py-2">
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex flex-column">
            <UniversalSearchableDropdown
              options={statusOptions}
              value={filters.status || ''}
              label="Status"
              placeholder="All Statuses"
              onChange={(e) => onFilterChange('status', e.target.value)}
              showIcon={false}
            />
          </Col>
        </Row>
        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={onCreateClick}
              >
                New CR
              </AppButton>
            )}
            <AppButton
              variant="outline-secondary"
              size="sm"
              icon="solar:restart-broken"
              onClick={onClearFilters}
            >
              Reset Filters
            </AppButton>
            {canAuditViewModel && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:history-broken"
                onClick={onOpenHistory}
              >
                Audit History
              </AppButton>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}
