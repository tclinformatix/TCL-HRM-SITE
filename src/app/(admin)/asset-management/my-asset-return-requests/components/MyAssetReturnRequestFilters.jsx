import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const MyAssetReturnRequestFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  categoryOptions = [],
  subCategoryOptions = [],
  assignmentOptions = [],
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  onCreateRequest,
  onOpenHistory,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const filterFieldMeta = [
    {
 key: 'category_id',
label: 'Category',
options: categoryOptions 
},
    {
 key: 'sub_category_id',
label: 'Sub Category',
options: subCategoryOptions 
},
    {
 key: 'assignment_id',
label: 'Assignment',
options: assignmentOptions 
},
    {
 key: 'status',
label: 'Status',
options: statusOptions 
},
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
            value={filters.category_id}
            onChange={(e) => onFilterChange('category_id', e.target.value)}
            placeholder="Select category..."
            showIcon={false}
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Sub Category"
            options={subCategoryOptions}
            value={filters.sub_category_id}
            onChange={(e) => onFilterChange('sub_category_id', e.target.value)}
            placeholder="Select sub category..."
            showIcon={false}
            disabled={!company || !filters.category_id}
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Assignment"
            options={assignmentOptions}
            value={filters.assignment_id}
            onChange={(e) => onFilterChange('assignment_id', e.target.value)}
            placeholder="Select assignment..."
            showIcon={false}
            disabled={!company || !filters.sub_category_id}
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
            disabled={!company}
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
              onClick={onCreateRequest}
              disabled={!company}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Return Request
            </AppButton>
          )}

          <AppButton
            variant="outline-secondary"
            size="sm"
            className="d-inline-flex align-items-center gap-1"
            onClick={onResetFilter}
            disabled={!canResetFilter}
            style={{ height: 38 }}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </AppButton>

          <ModelHistoryButton
            onClick={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default MyAssetReturnRequestFilters
