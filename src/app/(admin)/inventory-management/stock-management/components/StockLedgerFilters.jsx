'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'

import { useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const StockLedgerFilters = ({
  filters = {},
  onFilterChange = () => { },
  onClearFilters = () => { },
  companyOptions = [],
  company = '',
  onCompanyChange = () => { },
  warehouseOptions = [],
  warehouseDropdown = {},
  itemOptions = [],
  itemDropdown = {},
  statusOptions = [],
  grnOptions = [],
  grnDropdown = {},
  movementTypeOptions = [],
}) => {
  const filterMeta = useMemo(
    () => [
      { key: 'item', label: 'Item', options: itemOptions },
      { key: 'warehouse', label: 'Warehouse', options: warehouseOptions },
      { key: 'stock_status', label: 'Stock Status', options: statusOptions },
      { key: 'grn', label: 'GRN', options: grnOptions },
      { key: 'movement_type', label: 'Movement Type', options: movementTypeOptions },
    ],
    [itemOptions, warehouseOptions, statusOptions, grnOptions, movementTypeOptions],
  )

  const appliedFilters = useMemo(() => {
    const applied = filterMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))

    if (filters.date_from) {
      applied.push({ key: 'date_from', label: 'Date From', value: filters.date_from })
    }
    if (filters.date_to) {
      applied.push({ key: 'date_to', label: 'Date To', value: filters.date_to })
    }
    if (filters.is_reversal === 'true') {
      applied.push({ key: 'is_reversal', label: 'Reversals Only', value: 'Yes' })
    }

    return applied
  }, [filters, filterMeta])

  const activeFilterCount = appliedFilters.length

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter} sticky={false}>
      <Row className="g-2 align-items-end">
        {/* Company */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* Item */}
        <Col xs={12} sm={6} md={3}>
          <UniversalSearchableDropdown
            className="w-100"
            {...itemDropdown}
            options={itemOptions}
            value={filters.item || ''}
            label="Item"
            onChange={(e) => onFilterChange('item', e.target.value)}
            placeholder="Select Item"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Warehouse */}
        <Col xs={12} sm={6} md={2}>
          <UniversalSearchableDropdown
            className="w-100"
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

        {/* Movement Type */}
        <Col xs={12} sm={6} md={2}>
          <UniversalSearchableDropdown
            className="w-100"
            options={movementTypeOptions}
            value={filters.movement_type || ''}
            label="Movement Type"
            onChange={(e) => onFilterChange('movement_type', e.target.value)}
            placeholder="Select Type"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Stock Status */}
        <Col xs={12} sm={6} md={2}>
          <UniversalSearchableDropdown
            className="w-100"
            options={statusOptions}
            value={filters.stock_status || ''}
            label="Stock Status"
            onChange={(e) => onFilterChange('stock_status', e.target.value)}
            placeholder="Select Status"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* GRN */}
        <Col xs={12} sm={6} md={3}>
          <UniversalSearchableDropdown
            className="w-100"
            {...grnDropdown}
            options={grnOptions}
            value={filters.grn || ''}
            label="GRN"
            onChange={(e) => onFilterChange('grn', e.target.value)}
            placeholder="Select GRN"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Date From */}
        <Col xs={12} sm={6} md={2}>
          <Form.Group className="w-100">
            <Form.Label>Date From</Form.Label>
            <UniversalDatePicker
              type="date"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
            />
          </Form.Group>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={2}>
          <Form.Group className="w-100">
            <Form.Label>Date To</Form.Label>
            <UniversalDatePicker
              type="date"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              disabled={!company}
            />
          </Form.Group>
        </Col>

        {/* Reversal Switch */}
        <Col xs={12} sm={6} md={2} className="pb-2">
          <Form.Check
            type="switch"
            id="is-reversal-switch"
            label="Reversals Only"
            checked={filters.is_reversal === 'true'}
            onChange={(e) => onFilterChange('is_reversal', e.target.checked ? 'true' : '')}
            disabled={!company}
            className="fs-13 text-muted mb-1"
          />
        </Col>
      </Row>

      <FilterActionButtons
        className="mt-2"
        showReset={true}
        onReset={onClearFilters}
        resetDisabled={activeFilterCount === 0}
      />
    </FilterContainer>
  )
}

export default StockLedgerFilters
