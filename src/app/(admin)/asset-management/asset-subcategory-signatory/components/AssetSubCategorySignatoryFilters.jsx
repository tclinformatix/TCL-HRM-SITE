'use client'

import { Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetSubCategorySignatoryFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  categoryOptions = [],
  category = '',
  onCategoryChange,
  subCategoryOptions = [],
  subCategory = '',
  onSubCategoryChange,
  canCreate = false,
  onOpenCreate,
  canAuditViewModel = false,
  onOpenHistory,
}) => {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          <Col xs={12} sm={6} md={3}>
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
              required
              options={categoryOptions}
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              placeholder="Select category..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={3}>
            <UniversalSearchableDropdown
              label="Sub Category"
              required
              options={subCategoryOptions}
              value={subCategory}
              onChange={(e) => onSubCategoryChange(e.target.value)}
              placeholder="Select sub category..."
              showIcon={false}
              disabled={!company || !category}
            />
          </Col>

          <Col className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <Button variant="primary" size="sm" onClick={onOpenCreate} disabled={!company || !category || !subCategory}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Layer
              </Button>
            )}
            {canAuditViewModel && (
              <Button variant="secondary" size="sm" onClick={onOpenHistory} disabled={!company || !category || !subCategory}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetSubCategorySignatoryFilters
