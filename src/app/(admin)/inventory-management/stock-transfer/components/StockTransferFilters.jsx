'use client'

import { useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const StockTransferFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  warehouseOptions = [],
  statusOptions = [],
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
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
    { key: 'source_warehouse', label: 'Source Warehouse', options: warehouseOptions },
    { key: 'destination_warehouse', label: 'Destination Warehouse', options: warehouseOptions },
    { key: 'status', label: 'Status', options: statusOptions },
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
  }, [filters, warehouseOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={3} className="d-flex">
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

        {/* Source Warehouse */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={warehouseOptions}
            value={filters.source_warehouse || ''}
            label="Source Warehouse"
            onChange={(e) => onFilterChange('source_warehouse', e.target.value)}
            placeholder="Select Source WH"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Destination Warehouse */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={warehouseOptions}
            value={filters.destination_warehouse || ''}
            label="Destination Warehouse"
            onChange={(e) => onFilterChange('destination_warehouse', e.target.value)}
            placeholder="Select Destination WH"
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
      </Row>

      <Row className="g-2 align-items-stretch mt-1">
        {/* Is Reversed */}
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

        {/* Date From */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="fs-12 text-muted mb-1">Date From</Form.Label>
            <Form.Control
              type="date"
              className="form-control-sm"
              style={{ height: 38 }}
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
            />
          </div>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="fs-12 text-muted mb-1">Date To</Form.Label>
            <Form.Control
              type="date"
              className="form-control-sm"
              style={{ height: 38 }}
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              disabled={!company}
            />
          </div>
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={!company}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create Stock Transfer
            </Button>
          )}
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
          <ModelHistoryButton show={canAuditViewModel} onClick={onOpenHistory} />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default StockTransferFilters
