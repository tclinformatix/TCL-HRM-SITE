'use client'

import { useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'

const StockLedgerFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  warehouseOptions = [],
  itemOptions = [],
  statusOptions = [],
  movementTypeOptions = [],
  grnOptions = [],
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined && k !== 'is_reversal'
    ).length + (filters.is_reversal === 'true' ? 1 : 0)
  }, [filters])

  const reversalOptions = [{ value: 'true', label: 'Reversals Only' }]

  const filterFieldMeta = [
    { key: 'item', label: 'Item', options: itemOptions },
    { key: 'warehouse', label: 'Warehouse', options: warehouseOptions },
    { key: 'movement_type', label: 'Movement Type', options: movementTypeOptions },
    { key: 'stock_status', label: 'Stock Status', options: statusOptions },
    { key: 'grn', label: 'GRN', options: grnOptions },
    { key: 'date_from', label: 'Date From', options: [] },
    { key: 'date_to', label: 'Date To', options: [] },
    { key: 'is_reversal', label: 'Reversals Only', options: reversalOptions },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, itemOptions, warehouseOptions, movementTypeOptions, statusOptions, grnOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-end">
        {/* Company */}
        <Col xs={12} sm={6} md={3}>
          <UniversalSearchableDropdown
            className="w-100"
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

        {/* Item */}
        <Col xs={12} sm={6} md={3}>
          <UniversalSearchableDropdown
            className="w-100"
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
            <Form.Label className="fs-12 text-muted mb-1">Date From</Form.Label>
            <Form.Control
              type="date"
              className="form-control-sm"
              style={{ height: 38 }}
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
            />
          </Form.Group>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={2}>
          <Form.Group className="w-100">
            <Form.Label className="fs-12 text-muted mb-1">Date To</Form.Label>
            <Form.Control
              type="date"
              className="form-control-sm"
              style={{ height: 38 }}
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

      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default StockLedgerFilters
