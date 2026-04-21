'use client'

import { Button, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  categoryOptions = [],
  subCategoryOptions = [],
  locationOptions = [],
  projectOptions = [],
  custodianOptions = [],
  filters = {},
  onFilterChange,
  searchText = '',
  onSearchTextChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreateAsset,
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
              label="Current Location"
              options={locationOptions}
              value={filters.current_location_id}
              onChange={(e) => onFilterChange('current_location_id', e.target.value)}
              placeholder="Select location..."
              showIcon={false}
              disabled={!company}
            />
          </Col>
        </Row>

        <Row className="mt-1 g-2 align-items-end">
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
              label="Custodian"
              options={custodianOptions}
              value={filters.custodian_employee_id}
              onChange={(e) => onFilterChange('custodian_employee_id', e.target.value)}
              placeholder="Select custodian..."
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

          <Col xs={12} md={3}>
            <Form.Group className="w-100 mb-0">
              <Form.Label>Search</Form.Label>
              <Form.Control
                size="md"
                value={searchText}
                onChange={(e) => onSearchTextChange(e.target.value)}
                placeholder="Search by status, category, sub category, asset code..."
                disabled={!company}
              />
            </Form.Group>
          </Col>
        </Row>

        <Row className="mt-1 g-2">
          <Col xs={12} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={!canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>

            {canCreate && (
              <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreateAsset} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Asset
              </Button>
            )}

            {canAuditViewModel && (
              <Button variant="secondary" size="sm" className="text-nowrap" onClick={onOpenHistory}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetFilters
