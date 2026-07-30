'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'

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
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
            required
            truncateLength={30}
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
        {/* Ordered tertiary → secondary → primary: the row ends on Create. */}
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company}>
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
          <ModelHistoryButton show={canAuditViewModel} onClick={onOpenHistory} />
          <BulkActionsDropdown
            can={can}
            onUpload={onBulkUpload}
            onHistory={onBulkHistory}
            disabled={!company}
          />
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 38, whiteSpace: 'nowrap' }}
              disabled={!company}>
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create Category
            </Button>
          )}
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ItemCategoryFilters
