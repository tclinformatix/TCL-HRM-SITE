import React, { useMemo } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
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
  const activeFilterCount = useMemo(() => {
    return [category, subCategory].filter(Boolean).length
  }, [category, subCategory])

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
              required
              options={categoryOptions}
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              placeholder="Select category..."
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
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
        </Row>

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <Button
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onOpenCreate}
                disabled={!company || !category || !subCategory}
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Layer
              </Button>
            )}
            {canAuditViewModel && (
              <Button
                variant="secondary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onOpenHistory}
                disabled={!company || !category || !subCategory}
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

export default AssetSubCategorySignatoryFilters
