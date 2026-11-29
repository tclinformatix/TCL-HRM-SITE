import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const AssetSubCategoryFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  canCreate = false,
  canAuditViewModel = false,
  onCreateSubCategory,
  onOpenHistory,
  categoryOptions = [],
  categoryDropdown = {},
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
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company..."
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Category"
            {...categoryDropdown}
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
        <Col xs={12}>
          <FilterActionButtons
            showCreate={canCreate}
            onCreate={onCreateSubCategory}
            createLabel="Create Sub Category"
            createDisabled={!company}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default AssetSubCategoryFilters
