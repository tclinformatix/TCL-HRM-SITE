'use client'

import { useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'

const StockBalanceFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  warehouseOptions = [],
  itemOptions = [],
  statusOptions = [],
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined && k !== 'has_stock'
    ).length + (filters.has_stock === 'true' ? 1 : 0)
  }, [filters])

  const hasStockOptions = [{
 value: 'true',
label: 'In Stock Only' 
}]

  const filterFieldMeta = [
    {
 key: 'item',
label: 'Item',
options: itemOptions 
},
    {
 key: 'warehouse',
label: 'Warehouse',
options: warehouseOptions 
},
    {
 key: 'stock_status',
label: 'Stock Status',
options: statusOptions 
},
    {
 key: 'has_stock',
label: 'In Stock Only',
options: hasStockOptions 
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
  }, [filters, itemOptions, warehouseOptions, statusOptions])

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

        {/* Has Stock Switch */}
        <Col xs={12} sm={6} md={2} className="pb-2">
          <Form.Check
            type="switch"
            id="has-stock-switch"
            label="In Stock Only"
            checked={filters.has_stock === 'true'}
            onChange={(e) => onFilterChange('has_stock', e.target.checked ? 'true' : '')}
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

export default StockBalanceFilters
