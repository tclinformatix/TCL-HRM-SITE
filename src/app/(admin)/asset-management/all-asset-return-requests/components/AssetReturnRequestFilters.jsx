import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const AssetReturnRequestFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  categoryOptions = [],
  categoryDropdown = {},
  subCategoryOptions = [],
  subCategoryDropdown = {},
  assignmentOptions = [],
  assignmentDropdown = {},
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canAuditViewModel = false,
  onOpenHistory,
  disabled = false,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const filterFieldMeta = [
    { key: 'category_id', label: 'Category', options: categoryOptions },
    { key: 'sub_category_id', label: 'Sub Category', options: subCategoryOptions },
    { key: 'assignment_id', label: 'Asset Assignment', options: assignmentOptions },
    { key: 'status', label: 'Status', options: statusOptions },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, categoryOptions, subCategoryOptions, assignmentOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company..."
            disabled={disabled}
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Category"
            {...categoryDropdown}
            options={categoryOptions}
            value={filters.category_id}
            onChange={(e) => onFilterChange('category_id', e.target.value)}
            placeholder="Select category..."
            showIcon={false}
            disabled={disabled || !company}
            isClearable
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Sub Category"
            {...subCategoryDropdown}
            options={subCategoryOptions}
            value={filters.sub_category_id}
            onChange={(e) => onFilterChange('sub_category_id', e.target.value)}
            placeholder="Select sub category..."
            showIcon={false}
            disabled={disabled || !filters.category_id}
            isClearable
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Asset Assignment"
            {...assignmentDropdown}
            options={assignmentOptions}
            value={filters.assignment_id}
            onChange={(e) => onFilterChange('assignment_id', e.target.value)}
            placeholder="Select assignment..."
            showIcon={false}
            disabled={disabled || !filters.category_id}
            isClearable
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
            disabled={disabled || !company}
            isClearable
          />
        </Col>
      </Row>

      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showReset={true}
            onReset={onResetFilter}
            resetDisabled={disabled || !canResetFilter}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            historyDisabled={disabled}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default AssetReturnRequestFilters
