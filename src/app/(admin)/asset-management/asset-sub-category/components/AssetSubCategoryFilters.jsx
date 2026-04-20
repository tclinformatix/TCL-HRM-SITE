'use client'

import { Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetSubCategoryFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  canCreate = false,
  canAuditViewModel = false,
  onCreateSubCategory,
  onOpenHistory,
  categoryOptions = [],
  category = '',
  onCategoryChange,
}) => {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          <Col xs={12} sm={6} md={4}>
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

          <Col xs={12} sm={6} md={3}>
            <UniversalSearchableDropdown
              label="Category"
              options={categoryOptions}
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              placeholder="All Categories..."
              showIcon={false}
              disabled={!company}
              isClearable
            />
          </Col>

          <Col className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <Button variant="primary" size="sm" onClick={onCreateSubCategory} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Sub Category
              </Button>
            )}
            {canAuditViewModel && (
              <Button variant="secondary" size="sm" onClick={onOpenHistory}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetSubCategoryFilters
