'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'

const ItemFilters = ({
  filters = {},
  onFilterChange = () => { },
  onClearFilters = () => { },
  companyOptions = [],
  company = '',
  onCompanyChange = () => { },
  categoryOptions = [],
  subcategoryOptions = [],
  canCreate = false,
  onCreateClick = () => { },
  canAuditViewModel = false,
  onOpenHistory = () => { },
  can = {},
  onBulkUpload,
  onBulkHistory,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  const booleanOptions = [
    { value: 'true', label: 'Yes' },
    { value: 'false', label: 'No' },
  ]

  const statusOptions = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
  ]

  const filterFieldMeta = [
    { key: 'category_id', label: 'Category', options: categoryOptions },
    { key: 'sub_category_id', label: 'Sub Category', options: subcategoryOptions },
    { key: 'is_active', label: 'Status', options: statusOptions },
    { key: 'is_stock_item', label: 'Stock Item', options: booleanOptions },
    { key: 'is_service', label: 'Is Service', options: booleanOptions },
    { key: 'is_producible', label: 'Is Producible', options: booleanOptions },
    { key: 'is_tool', label: 'Is Tool', options: booleanOptions },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, categoryOptions, subcategoryOptions])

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

        {/* Sub Category */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={subcategoryOptions}
            value={filters.sub_category_id || ''}
            label="Sub Category"
            onChange={(e) => onFilterChange('sub_category_id', e.target.value)}
            placeholder="All Sub Categories"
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

        {/* Stock Item */}
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={booleanOptions}
            value={filters.is_stock_item || ''}
            label="Stock Item"
            onChange={(e) => onFilterChange('is_stock_item', e.target.value)}
            placeholder="All"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Service */}
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={booleanOptions}
            value={filters.is_service || ''}
            label="Is Service"
            onChange={(e) => onFilterChange('is_service', e.target.value)}
            placeholder="All"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Producible */}
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={booleanOptions}
            value={filters.is_producible || ''}
            label="Is Producible"
            onChange={(e) => onFilterChange('is_producible', e.target.value)}
            placeholder="All"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Tool */}
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={booleanOptions}
            value={filters.is_tool || ''}
            label="Is Tool"
            onChange={(e) => onFilterChange('is_tool', e.target.value)}
            placeholder="All"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      {/* Action Buttons */}
      <Row className="mt-2 align-items-center">
        {/* Ordered tertiary → secondary → primary: the row ends on Create. */}
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          <AppButton
            variant="secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company}>
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </AppButton>
          <ModelHistoryButton show={canAuditViewModel} onClick={onOpenHistory} />
          <BulkActionsDropdown
            can={can}
            onUpload={onBulkUpload}
            onHistory={onBulkHistory}
            disabled={!company}
          />
          {canCreate && (
            <AppButton
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 38, whiteSpace: 'nowrap' }}
              disabled={!company}>
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create Item
            </AppButton>
          )}
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ItemFilters
