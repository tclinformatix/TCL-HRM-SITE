'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import ResetButton from '@/components/ui/buttons/ResetButton'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import ExportButtons from '@/components/ui/ExportButtons'

const ItemSubCategoryFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  categoryOptions = [],
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  can = {},
  onBulkUpload,
  onBulkHistory,
  canExport = false,
  preActions = null,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && k !== 'company' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  const filterFieldMeta = [{ key: 'category_id', label: 'Category', options: categoryOptions }]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, categoryOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* Category */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={categoryOptions}
            value={filters.category_id || ''}
            label="Category"
            onChange={(e) => onFilterChange('category_id', e.target.value)}
            placeholder="All Categories"
            showIcon={false}
            disabled={!company}
            truncateLength={30}
          />
        </Col>
      </Row>

      {/* Reset Button on bottom right of filter panel with default height */}
      <div className="d-flex justify-content-end align-items-center mt-2 pt-1">
        <ResetButton
          variant="outline-secondary"
          onClick={onClearFilters}
          disabled={activeFilterCount === 0}
        />
      </div>

      {/* Action Buttons */}
      <FilterActionButtons
        preActions={preActions}
        showReset={false}
        showHistory={canAuditViewModel}
        onHistory={onOpenHistory}
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Create Subcategory"
        createDisabled={!company}
      >
        <BulkActionsDropdown
          can={can}
          onUpload={onBulkUpload}
          onHistory={onBulkHistory}
          disabled={!company}
        />
        <ExportButtons
          slug="item-subcategory"
          companyId={company}
          filters={filters.category_id ? { category_id: filters.category_id } : {}}
          canExport={canExport}
          disabled={!company}
        />
      </FilterActionButtons>
    </FilterContainer>
  )
}

export default ItemSubCategoryFilters
