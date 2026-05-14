'use client'

import React from 'react'
import { Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AllAssetRequestFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  categoryOptions = [],
  subCategoryOptions = [],
  projectOptions = [],
  employeeOptions = [],
  requestTypeOptions = [],
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  onCreateRequest,
  onOpenHistory,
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
              disabled={!company}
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
              disabled={!company}
            />
          </Col>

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
        </Row>

        <Row className="mt-1 g-2 align-items-end">
          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Request Type"
              options={requestTypeOptions}
              value={filters.request_type}
              onChange={(e) => onFilterChange('request_type', e.target.value)}
              placeholder="Select type..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Project"
              options={projectOptions}
              value={filters.project_code}
              onChange={(e) => onFilterChange('project_code', e.target.value)}
              placeholder="Select project..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} md={3}>
            <UniversalSearchableDropdown
              label="Requester (Employee)"
              options={employeeOptions}
              value={filters.employee_id}
              onChange={(e) => onFilterChange('employee_id', e.target.value)}
              placeholder="Select employee..."
              showIcon={false}
              disabled={!company}
            />
          </Col>
        </Row>

        <Row className="mt-1 g-2">
          <Col xs={12} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={!canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>

            {canCreate && (
              <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreateRequest} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Request
              </Button>
            )}

            <Button variant="secondary" size="sm" className="text-nowrap" onClick={onOpenHistory}>
              <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
            </Button>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AllAssetRequestFilters
