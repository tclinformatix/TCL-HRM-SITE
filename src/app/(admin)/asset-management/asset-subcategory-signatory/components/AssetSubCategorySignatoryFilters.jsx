import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const AssetSubCategorySignatoryFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  categoryOptions = [],
  category = '',
  onCategoryChange,
  subCategoryOptions = [],
  subCategoryDropdown = {},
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

  const appliedFilters = useMemo(() => {
    const result = []
    if (category) {
      result.push({
        key: 'category',
        label: 'Category',
        value: categoryOptions.find((o) => String(o.value) === String(category))?.label ?? category,
      })
    }
    if (subCategory) {
      result.push({
        key: 'subCategory',
        label: 'Sub Category',
        value: subCategoryOptions.find((o) => String(o.value) === String(subCategory))?.label ?? subCategory,
      })
    }
    return result
  }, [category, subCategory, categoryOptions, subCategoryOptions])

  const handleRemoveFilter = (key) => {
    if (key === 'category') onCategoryChange('')
    if (key === 'subCategory') onSubCategoryChange('')
  }

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={3} className="d-flex">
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
            {...subCategoryDropdown}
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
        <Col xs={12}>
          <FilterActionButtons
            showCreate={canCreate}
            onCreate={onOpenCreate}
            createLabel="Create Layer"
            createDisabled={!company || !category || !subCategory}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            historyDisabled={!company || !category || !subCategory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default AssetSubCategorySignatoryFilters
