'use client'

import React from 'react'
import { Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetReturnRequestFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  categoryOptions = [],
  subCategoryOptions = [],
  assignmentOptions = [],
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canAuditViewModel = false,
  onOpenHistory,
  disabled = false,
}) => {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          <Col xs={12} md={3}>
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

          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Category"
              options={categoryOptions}
              value={filters.category_id}
              onChange={(e) => onFilterChange('category_id', e.target.value)}
              placeholder="Select category..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
            />
          </Col>

          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Sub Category"
              options={subCategoryOptions}
              value={filters.sub_category_id}
              onChange={(e) => onFilterChange('sub_category_id', e.target.value)}
              placeholder="Select sub category..."
              showIcon={false}
              disabled={disabled || !filters.category_id}
              isClearable
            />
          </Col>

          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Asset Assignment"
              options={assignmentOptions}
              value={filters.assignment_id}
              onChange={(e) => onFilterChange('assignment_id', e.target.value)}
              placeholder="Select assignment..."
              showIcon={false}
              disabled={disabled || !filters.category_id}
              isClearable
            />
          </Col>
        </Row>

        <Row className="mt-1 g-2 align-items-end">
          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Status"
              options={statusOptions}
              value={filters.status}
              onChange={(e) => onFilterChange('status', e.target.value)}
              placeholder="Select status..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
            />
          </Col>
        </Row>

        <Row className="mt-1 g-2">
          <Col xs={12} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={disabled || !canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canAuditViewModel && (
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

export default AssetReturnRequestFilters
