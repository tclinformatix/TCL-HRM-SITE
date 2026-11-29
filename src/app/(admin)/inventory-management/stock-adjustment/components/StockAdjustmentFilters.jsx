'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import CompanyFilter from '@/components/ui/CompanyFilter'

const StockAdjustmentFilters = ({
  filters = {},
  onFilterChange = () => { },
  onClearFilters = () => { },
  companyOptions = [],
  company = '',
  onCompanyChange = () => { },
  warehouseOptions = [],
  warehouseDropdown = {},
  statusOptions = [],
  reasonOptions = [],
  canCreate = false,
  onCreateClick = () => { },
  canAuditViewModel = false,
  onOpenHistory = () => { },
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const reversedOptions = [
    { value: 'true', label: 'Reversed Only' },
    { value: 'false', label: 'Active (Not Reversed)' },
  ]

  const filterFieldMeta = [
    { key: 'warehouse', label: 'Warehouse', options: warehouseOptions },
    { key: 'status', label: 'Status', options: statusOptions },
    { key: 'reason_code', label: 'Reason', options: reasonOptions },
    { key: 'is_reversed', label: 'Reversed', options: reversedOptions },
    { key: 'date_from', label: 'Date From', options: [] },
    { key: 'date_to', label: 'Date To', options: [] },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, warehouseOptions, statusOptions, reasonOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* Warehouse */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            {...warehouseDropdown}
            options={warehouseOptions}
            value={filters.warehouse || ''}
            label="Warehouse"
            onChange={(e) => onFilterChange('warehouse', e.target.value)}
            placeholder="Select Warehouse"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={filters.status || ''}
            label="Status"
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="Select Status"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Reversed */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={reversedOptions}
            value={filters.is_reversed || ''}
            label="Reversed"
            onChange={(e) => onFilterChange('is_reversed', e.target.value)}
            placeholder="Select Reversed"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <Row className="g-2 align-items-stretch mt-1">
        {/* Reason */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={reasonOptions}
            value={filters.reason_code || ''}
            label="Reason"
            onChange={(e) => onFilterChange('reason_code', e.target.value)}
            placeholder="Select Reason"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Date From */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label>Date From</Form.Label>
            <UniversalDatePicker
              type="date"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
            />
          </div>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label>Date To</Form.Label>
            <UniversalDatePicker
              type="date"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              disabled={!company}
            />
          </div>
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showReset
            onReset={onClearFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            showCreate={canCreate}
            onCreate={onCreateClick}
            createLabel="Create Stock Adjustment"
            createDisabled={!company}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default StockAdjustmentFilters
