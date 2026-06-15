import React, { useMemo } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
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

          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Category"
              options={categoryOptions}
              value={filters.category_id}
              onChange={(e) => onFilterChange('category_id', e.target.value)}
              placeholder="Select category..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Sub Category"
              options={subCategoryOptions}
              value={filters.sub_category_id}
              onChange={(e) => onFilterChange('sub_category_id', e.target.value)}
              placeholder="Select sub category..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Current Location"
              options={locationOptions}
              value={filters.current_location_id}
              onChange={(e) => onFilterChange('current_location_id', e.target.value)}
              placeholder="Select location..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Project"
              options={projectOptions}
              value={filters.project_code}
              onChange={(e) => onFilterChange('project_code', e.target.value)}
              placeholder="Select project..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label="Custodian"
              options={custodianOptions}
              value={filters.custodian_employee_id}
              onChange={(e) => onFilterChange('custodian_employee_id', e.target.value)}
              placeholder="Select custodian..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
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

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <Button
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onCreateAsset}
                disabled={!company}
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Asset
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

export default AssetFilters
