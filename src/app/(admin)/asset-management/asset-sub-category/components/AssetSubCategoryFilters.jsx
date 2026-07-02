import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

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

  const appliedFilters = useMemo(() => {
    if (!category) return []
    return [
      {
        key: 'category',
        label: 'Category',
        value: categoryOptions.find((o) => String(o.value) === String(category))?.label ?? category,
      },
    ]
  }, [category, categoryOptions])

  const handleRemoveFilter = (key) => {
    if (key === 'category') onCategoryChange('')
  }

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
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
            <AppButton
              variant="primary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onCreateSubCategory}
              disabled={!company}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Sub Category
            </AppButton>
          )}
          <ModelHistoryButton
            show={canAuditViewModel}
            onClick={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default AssetSubCategoryFilters
