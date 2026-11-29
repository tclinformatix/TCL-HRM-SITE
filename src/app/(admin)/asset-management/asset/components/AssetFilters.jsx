import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const AssetFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  statusOptions = [],
  categoryOptions = [],
  categoryDropdown = {},
  subCategoryOptions = [],
  subCategoryDropdown = {},
  locationOptions = [],
  locationDropdown = {},
  projectOptions = [],
  projectDropdown = {},
  custodianOptions = [],
  custodianDropdown = {},
  filters = {},
  onFilterChange,
  searchText = '',
  onSearchTextChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreateAsset,
  onOpenHistory,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const filterFieldMeta = [
    { key: 'category_id', label: 'Category', options: categoryOptions },
    { key: 'sub_category_id', label: 'Sub Category', options: subCategoryOptions },
    { key: 'current_location_id', label: 'Current Location', options: locationOptions },
    { key: 'project_code', label: 'Project', options: projectOptions },
    { key: 'custodian_employee_id', label: 'Custodian', options: custodianOptions },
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
  }, [filters, categoryOptions, subCategoryOptions, locationOptions, projectOptions, custodianOptions, statusOptions])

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
            disabled={!company}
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
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Current Location"
            {...locationDropdown}
            options={locationOptions}
            value={filters.current_location_id}
            onChange={(e) => onFilterChange('current_location_id', e.target.value)}
            placeholder="Select location..."
            showIcon={false}
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Project"
            {...projectDropdown}
            options={projectOptions}
            value={filters.project_code}
            onChange={(e) => onFilterChange('project_code', e.target.value)}
            placeholder="Select project..."
            showIcon={false}
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Custodian"
            {...custodianDropdown}
            options={custodianOptions}
            value={filters.custodian_employee_id}
            onChange={(e) => onFilterChange('custodian_employee_id', e.target.value)}
            placeholder="Select custodian..."
            showIcon={false}
            disabled={!company}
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
        <Col xs={12}>
          <FilterActionButtons
            showCreate={canCreate}
            onCreate={onCreateAsset}
            createLabel="Create Asset"
            createDisabled={!company}
            showReset={true}
            onReset={onResetFilter}
            resetDisabled={!canResetFilter}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default AssetFilters
