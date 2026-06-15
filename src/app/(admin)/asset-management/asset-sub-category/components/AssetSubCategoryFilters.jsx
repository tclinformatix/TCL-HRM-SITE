import React, { useMemo } from 'react'
import { Button, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import FilterContainer from '@/components/FilterContainer'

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
  const activeFilterCount = useMemo(() => {
    return [category].filter(Boolean).length
  }, [category])

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={4} className="d-flex">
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
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            placeholder="All Categories..."
            showIcon={false}
            disabled={!company}
            isClearable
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
              onClick={onCreateSubCategory}
              disabled={!company}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Sub Category
            </Button>
          )}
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
    </FilterContainer>
  )
}

export default AssetSubCategoryFilters
