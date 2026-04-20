'use client'

import { Button, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  filterKeyOptions = [],
  filterKey = '',
  onFilterKeyChange,
  filterValueOptions = [],
  filterValue = '',
  onFilterValueChange,
  searchText = '',
  onSearchTextChange,
  onApplyFilter,
  onResetFilter,
  filterValueLabel = 'Filter Value',
  canCreate = false,
  canAuditViewModel = false,
  onCreateAsset,
  onOpenHistory,
}) => {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          <Col xs={12} md={4}>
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

          <Col xs={12} md={4}>
            <UniversalSearchableDropdown
              label="Filter Key"
              options={filterKeyOptions}
              value={filterKey}
              onChange={(e) => onFilterKeyChange(e.target.value)}
              placeholder="Select key..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} md={4}>
            <UniversalSearchableDropdown
              label={filterValueLabel}
              options={filterValueOptions}
              value={filterValue}
              onChange={(e) => onFilterValueChange(e.target.value)}
              placeholder={filterKey ? 'Select value...' : 'Select key first'}
              showIcon={false}
              disabled={!company || !filterKey}
            />
          </Col>
        </Row>

        <Row className="mt-1 g-2 align-items-end">
          <Col xs={12} lg={5}>
            <Form.Group className="w-100 mb-0">
              <Form.Label>Search</Form.Label>
              <Form.Control
                size="sm"
                value={searchText}
                onChange={(e) => onSearchTextChange(e.target.value)}
                placeholder="Search by status, category, sub category, asset code..."
                disabled={!company}
              />
            </Form.Group>
          </Col>

          <Col xs={12} lg={7} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={!filterKey && !filterValue && !searchText}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            <Button variant="info" size="sm" className="text-nowrap" onClick={onApplyFilter} disabled={!company || !filterKey || !filterValue}>
              <IconifyIcon icon="solar:filter-broken" className="me-1" /> Filter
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
