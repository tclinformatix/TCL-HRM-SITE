'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import ExportButtons from '@/components/ui/ExportButtons'

const ItemCategoryFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  parentCategoryOptions = [],
  valuationMethodOptions = [],
  statusOptions = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
  ],
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  can = {},
  onBulkUpload,
  onBulkHistory,
  canExport = false,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  const filterFieldMeta = [
    { key: 'parent_id', label: 'Parent Category', options: parentCategoryOptions },
    { key: 'valuation_method', label: 'Valuation Method', options: valuationMethodOptions },
    { key: 'is_active', label: 'Status', options: statusOptions },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, parentCategoryOptions, valuationMethodOptions, statusOptions])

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

        {/* Parent Category */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={parentCategoryOptions}
            value={filters.parent_id || ''}
            label="Parent Category"
            onChange={(e) => onFilterChange('parent_id', e.target.value)}
            placeholder="All Parents"
            showIcon={false}
            disabled={!company}
            truncateLength={30}
          />
        </Col>

        {/* Valuation Method */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={valuationMethodOptions}
            value={filters.valuation_method || ''}
            label="Valuation Method"
            onChange={(e) => onFilterChange('valuation_method', e.target.value)}
            placeholder="All Methods"
            showIcon={false}
            disabled={!company}
            truncateLength={30}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={filters.is_active || ''}
            label="Status"
            onChange={(e) => onFilterChange('is_active', e.target.value)}
            placeholder="All Statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      {/* Action Buttons in a separate row */}
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showReset
            onReset={onClearFilters}
            resetVariant="secondary"
            resetDisabled={!company}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            showCreate={canCreate}
            onCreate={onCreateClick}
            createLabel="Create Category"
            createDisabled={!company}
          >
            <BulkActionsDropdown
              can={can}
              onUpload={onBulkUpload}
              onHistory={onBulkHistory}
              disabled={!company}
            />
            <ExportButtons slug="item-category" companyId={company} canExport={canExport} disabled={!company} />
          </FilterActionButtons>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ItemCategoryFilters
