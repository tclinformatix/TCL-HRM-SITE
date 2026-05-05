'use client'

import { Button, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetMaintainerFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  categoryOptions = [],
  category = '',
  onCategoryChange,
  subCategoryOptions = [],
  subCategory = '',
  onSubCategoryChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreateMaintainer,
  onOpenHistory,
  disabled = false,
}) => {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          <Col xs={12} sm={6} lg={4}>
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

          <Col xs={12} sm={6} lg={4}>
            <UniversalSearchableDropdown
              label="Category"
              options={categoryOptions}
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              placeholder="All Categories..."
              showIcon={false}
              disabled={disabled || !company}
              isClearable
            />
          </Col>

          <Col xs={12} sm={6} lg={4}>
            <UniversalSearchableDropdown
              label="Sub Category"
              options={subCategoryOptions}
              value={subCategory}
              onChange={(e) => onSubCategoryChange(e.target.value)}
              placeholder="All Sub Categories..."
              showIcon={false}
              disabled={disabled || !company || !category}
              isClearable
            />
          </Col>
        </Row>

        <Row className="align-items-end g-2 mt-2">
          <Col className="d-flex justify-content-end gap-2 pb-1 flex-wrap">
            <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilter} disabled={disabled || !canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canCreate &&  (
              <Button
                variant="success"
                size="sm"
                className="text-nowrap"
                onClick={onCreateMaintainer}
                disabled={disabled || !company || !subCategory}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Maintainer
              </Button>
            )}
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

export default AssetMaintainerFilters
